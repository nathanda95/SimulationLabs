"""Encrypted, offline Compose snapshots for the platform database and simulation store."""

import argparse
import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import tarfile
import tempfile
import uuid

BACKUP_NAME = re.compile(r"simulationlabs-\d{8}T\d{6}Z-[a-f0-9]{12}\.tar\.gpg")
REF = re.compile(r"simulation:([a-z0-9]+(?:-[a-z0-9]+)*):([a-f0-9]{40}):(sha256:[a-f0-9]{64})")
SEGMENT = re.compile(r"[A-Za-z0-9_-][A-Za-z0-9_.-]*")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def checksum(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def inventory(root):
    files = {}
    for folder, dirs, names in os.walk(root):
        for name in dirs + names:
            path = Path(folder) / name
            require(not path.is_symlink() and (path.is_dir() or path.is_file()),
                    "Lien ou type de fichier inattendu.")
            if path.is_file():
                files[path.relative_to(root).as_posix()] = checksum(path)
    return files


def run(cmd, **kwargs):
    return subprocess.run(cmd, check=True, **kwargs)


def compose(args, *command, **kwargs):
    definition = Path(__file__).with_name("compose.yml")
    kwargs.setdefault("stdin", subprocess.DEVNULL)
    return run(["docker", "compose", "--env-file", args.env_file, "-f", definition,
                "-p", args.project, *command], **kwargs)


def database(args, command, *params, **kwargs):
    return compose(args, "exec", "-T", "db", "sh", "-ec",
                   'export PGPASSWORD="$SIMULATION_DB_PASSWORD"; exec "$@"', "db",
                   command, "-h", "127.0.0.1", "-U", "simulation_academy",
                   "-d", "simulation_academy", *params, **kwargs)


def sql(args, statement):
    return database(args, "psql", "-XAt", "-v", "ON_ERROR_STOP=1", "-c", statement,
                    stdout=subprocess.PIPE, text=True).stdout.strip()


def check_offline(args):
    for status in ("running", "restarting"):
        active = compose(args, "ps", "-q", "--status", status, "api", "web", "migrate",
                         stdout=subprocess.PIPE, text=True).stdout.strip()
        require(not active, "Arrêter api, web et le service de migration avant l’opération.")
    config = json.loads(compose(args, "config", "--format", "json",
                                stdout=subprocess.PIPE, text=True).stdout)
    volumes = config["services"]["api"]["volumes"]
    require(any(volume["type"] == "bind" and
                volume["target"] == "/var/lib/simulation-labs/simulations" and
                Path(volume["source"]).resolve() == args.storage.resolve()
                for volume in volumes),
            "SIMULATION_STORAGE doit être le montage hôte correspondant à --storage.")


def crypt(args, source, output, encrypt):
    home = output.parent / "gnupg"
    home.mkdir(mode=0o700, exist_ok=True)
    command = ["gpg", "--homedir", home, "--no-options", "--batch", "--yes",
               "--pinentry-mode", "loopback", "--no-symkey-cache",
               "--passphrase-file", args.key_file, "--output", output]
    command.extend(["--cipher-algo", "AES256", "--symmetric"] if encrypt else ["--decrypt"])
    try:
        run([*command, source], stdout=subprocess.DEVNULL)
    finally:
        subprocess.run(["gpgconf", "--homedir", home, "--kill", "gpg-agent"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)


def snapshot_store(storage, snapshot):
    snapshot.mkdir()
    registry = storage / "registry.json"
    if not registry.exists():
        require(not any(path.is_dir() and not path.name.startswith(".") for path in storage.iterdir()),
                "Versions présentes sans registre.")
        return
    require(registry.is_file() and not registry.is_symlink(), "Registre local invalide.")
    shutil.copyfile(registry, snapshot / "registry.json")
    data = json.loads(registry.read_text())
    require(data["schemaVersion"] == 1, "Version de registre inconnue.")
    for identifier, item in data["simulations"].items():
        require(item["latest"] in item["versions"], "Version active absente.")
        for commit, version in item["versions"].items():
            match = REF.fullmatch(f"simulation:{identifier}:{commit}:{version['digest']}")
            require(match and version["commit"] == commit, "Identité historique invalide.")
            source = storage / identifier / commit
            require(all(not path.is_symlink() for path in (source.parent, source, source / "files")),
                    "Lien sous le stockage des simulations.")
            require(json.loads((source / "version.json").read_text())["digest"] == version["digest"],
                    "Digest historique incohérent.")
            require(not (source / "version.json").is_symlink(), "Descripteur lié refusé.")
            actual = inventory(source / "files")
            require(actual == {name: info["sha256"] for name, info in version["files"].items()}
                    and version["entrypoint"] in actual, "Simulation incomplète ou corrompue.")
            require(all(all(SEGMENT.fullmatch(part) for part in name.split("/"))
                        for name in actual), "Chemin de ressource invalide.")
            target = snapshot / identifier / commit
            target.mkdir(parents=True)
            shutil.copytree(source / "files", target / "files")
            shutil.copyfile(source / "version.json", target / "version.json")


def references(args):
    value = sql(args, "SELECT coalesce(json_agg(DISTINCT artifact_ref), '[]'::json) "
                      "FROM public.museum_versions WHERE artifact_ref IS NOT NULL")
    return json.loads(value)


def check_references(values, storage):
    if not values:
        return
    data = json.loads((storage / "registry.json").read_text())["simulations"]
    for value in values:
        match = REF.fullmatch(value)
        require(match, "Référence de musée de format inconnu.")
        identifier, commit, digest = match.groups()
        entry = data.get(identifier, {}).get("versions", {}).get(commit)
        require(entry and entry["digest"] == digest, "Référence historique absente du stockage.")


def save(args, work):
    check_offline(args)
    require(args.destination.is_dir(), "Destination externe absente.")
    require(args.storage not in args.destination.resolve().parents and
            args.storage != args.destination.resolve(), "Destination comprise dans le stockage source.")
    timestamp = datetime.datetime.now(datetime.timezone.utc)
    payload = work / "payload"
    payload.mkdir()
    with (args.storage / ".install.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        snapshot_store(args.storage, payload / "simulations")
        refs = references(args)
        check_references(refs, payload / "simulations")
        with (payload / "postgres.dump").open("wb") as dump:
            database(args, "pg_dump", "--format=custom", "--no-owner", "--no-acl", stdout=dump)
        version = sql(args, "SHOW server_version_num")
        migrations = sql(args, "SELECT count(*) FROM drizzle.__drizzle_migrations")
    manifest = {"schema": 1, "createdAt": timestamp.isoformat(),
                "postgresVersion": int(version), "migrationCount": int(migrations),
                "museumRefs": refs, "files": inventory(payload)}
    (payload / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    bundle = work / "snapshot.tar"
    with tarfile.open(bundle, "w") as archive:
        for path in sorted(payload.iterdir()):
            archive.add(path, arcname=path.name)
    encrypted = work / "encrypted.gpg"
    crypt(args, bundle, encrypted, encrypt=True)
    name = f"simulationlabs-{timestamp:%Y%m%dT%H%M%SZ}-{uuid.uuid4().hex[:12]}.tar.gpg"
    temporary = args.destination / f".{name}.partial"
    try:
        with encrypted.open("rb") as source, temporary.open("xb") as target:
            shutil.copyfileobj(source, target)
            target.flush()
            os.fsync(target.fileno())
        require(checksum(temporary) == checksum(encrypted), "Copie externe incohérente.")
        verified = work / "verified.tar"
        crypt(args, temporary, verified, encrypt=False)
        require(checksum(verified) == checksum(bundle), "Vérification après chiffrement échouée.")
        os.replace(temporary, args.destination / name)
        fd = os.open(args.destination, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
    finally:
        temporary.unlink(missing_ok=True)
    # Pin this newly verified archive regardless of timestamp ties.
    others = sorted((path for path in args.destination.iterdir()
                     if path.name != name and BACKUP_NAME.fullmatch(path.name)
                     and path.is_file() and not path.is_symlink()), reverse=True)
    for old in others[args.keep - 1:]:
        old.unlink()
    print(args.destination / name)


def unpack(bundle, output):
    seen = set()
    with tarfile.open(bundle, "r:") as archive:
        for member in archive:
            parts = member.name.split("/")
            require(all(SEGMENT.fullmatch(part) for part in parts) and
                    member.name not in seen and (member.isdir() or member.isfile()),
                    "Type, doublon ou chemin de sauvegarde refusé.")
            require(parts[0] == "simulations" or
                    (len(parts) == 1 and parts[0] in ("manifest.json", "postgres.dump")
                     and member.isfile()), "Entrée inattendue.")
            seen.add(member.name)
            path = output.joinpath(*parts)
            if member.isdir():
                path.mkdir(parents=True, exist_ok=True)
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                with archive.extractfile(member) as source, path.open("xb") as target:
                    shutil.copyfileobj(source, target)
    metadata = json.loads((output / "manifest.json").read_text())
    require(metadata["schema"] == 1, "Schéma de sauvegarde inconnu.")
    files = inventory(output)
    del files["manifest.json"]
    require(files == metadata["files"] and "postgres.dump" in files, "Checksums invalides.")
    check_references(metadata["museumRefs"], output / "simulations")
    return metadata


def restore(args, work):
    check_offline(args)
    require(not args.storage.exists() or (args.storage.is_dir() and
            not any(args.storage.iterdir())), "Le stockage de destination doit être neuf ou vide.")
    bundle = work / "snapshot.tar"
    crypt(args, args.archive, bundle, encrypt=False)
    output = work / "payload"
    metadata = unpack(bundle, output)
    version = int(sql(args, "SHOW server_version_num"))
    require(version // 10000 == metadata["postgresVersion"] // 10000,
            "Version majeure PostgreSQL incompatible.")
    require(sql(args, "SELECT count(*) FROM pg_namespace "
                      "WHERE nspname NOT IN ('public', 'information_schema') "
                      "AND nspname NOT LIKE 'pg_%'") == "0" and
            sql(args, "SELECT count(*) FROM pg_class c JOIN pg_namespace n "
                      "ON n.oid=c.relnamespace WHERE n.nspname='public'") == "0",
            "La base de destination doit être vierge.")
    args.storage.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".restore-", dir=args.storage.parent) as stage:
        staged = Path(stage) / "simulations"
        shutil.copytree(output / "simulations", staged)
        for folder, _, names in os.walk(staged):
            os.chmod(folder, 0o755)
            for name in names:
                (Path(folder) / name).chmod(0o644)
        with (output / "postgres.dump").open("rb") as dump:
            database(args, "pg_restore", "--single-transaction", "--exit-on-error",
                     "--no-owner", "--no-acl", stdin=dump)
        require(set(references(args)) == set(metadata["museumRefs"]),
                "Références restaurées incohérentes.")
        require(int(sql(args, "SELECT count(*) FROM drizzle.__drizzle_migrations")) ==
                metadata["migrationCount"], "Journal des migrations incohérent.")
        os.replace(staged, args.storage)
    print("Restauration terminée. Démarrer la pile compatible et effectuer la recette de lecture.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    backup = commands.add_parser("backup")
    backup.add_argument("--destination", required=True, type=Path)
    backup.add_argument("--keep", type=int, default=7)
    recover = commands.add_parser("restore")
    recover.add_argument("--archive", required=True, type=Path)
    for command in (backup, recover):
        command.add_argument("--project", required=True)
        for flag in ("env-file", "storage", "key-file"):
            command.add_argument("--" + flag, required=True, type=Path)
    args = parser.parse_args()
    require(args.key_file.is_file() and not args.key_file.is_symlink() and
            not (stat.S_IMODE(args.key_file.stat().st_mode) & 0o077),
            "Fichier de phrase secrète privé requis.")
    args.storage = args.storage.resolve()
    os.umask(0o077)
    if args.command == "backup":
        require(args.keep >= 1, "La rotation doit conserver au moins une copie.")
        require(args.storage.is_dir(), "Stockage des simulations absent.")
        args.destination = args.destination.resolve()
        require(args.destination not in args.key_file.resolve().parents,
                "Stocker la phrase secrète séparément.")
        with (args.destination / ".backup.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            with tempfile.TemporaryDirectory(prefix="simulationlabs-backup-") as work:
                save(args, Path(work))
    else:
        with tempfile.TemporaryDirectory(prefix="simulationlabs-restore-") as work:
            restore(args, Path(work))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, OSError, subprocess.SubprocessError, tarfile.TarError) as error:
        raise SystemExit(f"Sauvegarde/restauration interrompue : {error}") from None
