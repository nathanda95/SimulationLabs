"""Pull approved OCI releases and apply them to an existing Compose installation."""

import argparse
import fcntl
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

from backup import require, run, sql

NAMESPACE = "ghcr.io/nathanda95/simulationlabs-"
DIGEST = r"sha256:[a-f0-9]{64}"
SLUG = r"[a-z0-9]+(?:-[a-z0-9]+)*"
SHA = r"[a-f0-9]{40}"
FILES = Path(__file__).resolve().parent
RESERVED = {"api", "web", "platform-releases", "simulations-releases", "content-releases"}


def capture(*command):
    return run(command, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, text=True).stdout.strip()


def state_write(path, state):
    temporary = path.with_suffix(".tmp")
    with temporary.open("w") as stream:
        json.dump(state, stream)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)
    fd = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def compose(args, release, *command):
    argv = ["docker", "compose", "--env-file", args.env_file, "-p", args.project,
            "-f", FILES / "compose.yml"]
    if not release:
        return run([*argv, *command], stdin=subprocess.DEVNULL)
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json") as override:
        config = {"services": {service: {"image": release["images"][image]}
                               for service, image in (("web", "web"), ("api", "api"),
                                                      ("migrate", "api"))}}
        json.dump(config, override)
        override.flush()
        return run([*argv, "-f", override.name, *command], stdin=subprocess.DEVNULL)


def matching(pattern, value):
    return isinstance(value, str) and re.fullmatch(pattern, value)


def checked_release(value, channel, sequence):
    require(value.get("schemaVersion") == 1 and value.get("channel") == channel
            and value.get("sequence") == sequence and matching(SHA, value.get("commit")),
            "Descripteur OCI incohérent.")
    if channel == "platform":
        require(matching(DIGEST, value.get("schemaDigest")), "Empreinte SQL invalide.")
        require(set(value["images"]) == {"api", "web"} and all(
            matching(re.escape(NAMESPACE + name + "@") + DIGEST, image)
            for name, image in value["images"].items()), "Images de plateforme invalides.")
    else:
        require(isinstance(value["bundles"], list) and all(
            matching(SLUG, bundle.get("id")) and bundle["id"] not in RESERVED and any(
                matching(re.escape(NAMESPACE + name + "@") + DIGEST, bundle.get("ref"))
                for name in (bundle["id"], "simulations-releases"))
            for bundle in value["bundles"]), "Bundle invalide.")
    return value


def fetch_releases(channel, current, processed=()):
    repository = NAMESPACE + channel + "-releases"
    tags = capture("oras", "repo", "tags", repository).splitlines()
    runs = sorted(int(tag[4:]) for tag in tags if re.fullmatch(r"run-[1-9][0-9]*", tag)
                  and int(tag[4:]) > current and int(tag[4:]) not in processed)
    if channel == "platform":
        runs = runs[-1:]
    for sequence in runs:
        digest = capture("oras", "resolve", f"{repository}:run-{sequence}")
        require(matching(DIGEST, digest), "Digest OCI invalide.")
        with tempfile.TemporaryDirectory() as output:
            run(["oras", "pull", "--output", output, f"{repository}@{digest}"],
                stdin=subprocess.DEVNULL)
            path = Path(output) / "release.json"
            require(path.is_file() and not path.is_symlink() and path.stat().st_size <= 1024 * 1024,
                    "Descripteur de release absent ou invalide.")
            yield checked_release(json.loads(path.read_text()), channel, sequence)


def deploy_platform(args, state_path, state, candidate):
    active = state.get("active")
    pending = state.get("candidate")
    if pending and pending != candidate:
        raise ValueError("Candidat en cours différent : reprendre la release déjà journalisée.")
    if not pending:
        for image in candidate["images"].values():
            run(["docker", "pull", image], stdin=subprocess.DEVNULL)
        state["candidate"] = candidate
        state["phase"] = "prepared"
        state_write(state_path, state)

    try:
        if state["phase"] == "prepared":
            compose(args, None, "up", "-d", "--wait", "db")
            migrated = sql(args, "SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL") == "t"
            require(migrated or not active, "Journal PostgreSQL absent pour une release active.")
            require(not migrated or active or args.backup_existing,
                    "Base existante sans état actif : vérifier puis utiliser --backup-existing.")
            compose(args, active, "stop", "web", "api")
            backup_args = ["python3", FILES / "backup.py", "backup", "--project", args.project,
                           "--env-file", args.env_file, "--storage", args.storage,
                           "--destination", args.backup_destination, "--key-file", args.key_file]
            if migrated:
                state["backup"] = capture(*backup_args)
            state["phase"] = "migrating"
            state_write(state_path, state)
        compose(args, candidate, "up", "--no-build", "--pull", "never",
                "--wait", "--wait-timeout", "120")
    except (OSError, ValueError, subprocess.SubprocessError):
        phase = state["phase"]
        state["phase"] = "recovery_required" if phase == "migrating" else "prepare_failed"
        state_write(state_path, state)
        # The previous binaries are safe before any migration or with identical SQL.
        if active and (phase == "prepared" or active["schemaDigest"] == candidate["schemaDigest"]):
            compose(args, active, "up", "--no-build", "--pull", "never",
                    "--wait", "--wait-timeout", "120")
            state["phase"] = "rolled_back"
        elif phase == "migrating":
            compose(args, candidate, "stop", "web", "api")
        state_write(state_path, state)
        raise
    state.update(active=candidate, previous=active, phase="active")
    state.pop("candidate", None)
    state_write(state_path, state)


def install_simulations(args, release, state, path):
    installer = FILES.parent.parent / "tooling/simulation/oci.py"
    versions = state.setdefault("versions", {})
    failed = False
    for bundle in release["bundles"]:
        if versions.get(bundle["id"], 0) >= release["sequence"]:
            continue
        try:
            run(["python3", installer, "install", "--activate", "--root", args.storage,
                 "--id", bundle["id"], "--commit", release["commit"], "--ref", bundle["ref"]],
                stdin=subprocess.DEVNULL)
        except subprocess.SubprocessError:
            print(f"Installation échouée pour {bundle['id']}.", flush=True)
            failed = True
            continue
        versions[bundle["id"]] = release["sequence"]
        state_write(path, state)
    if failed:
        raise subprocess.SubprocessError("Un bundle n’a pas pu être installé.")
    state.setdefault("processed", []).append(release["sequence"])
    state_write(path, state)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("channel", choices=["platform", "simulations"])
    parser.add_argument("--project", required=True)
    for flag in ("env-file", "storage", "state-dir"):
        parser.add_argument("--" + flag, required=True, type=Path)
    parser.add_argument("--backup-destination", type=Path)
    parser.add_argument("--key-file", type=Path)
    parser.add_argument("--backup-existing", action="store_true")
    parser.add_argument("--retry", action="store_true")
    args = parser.parse_args()
    require(args.channel != "platform" or (args.backup_destination and args.key_file),
            "Destination et clé des sauvegardes requises.")
    os.umask(0o077)
    args.state_dir.mkdir(parents=True, exist_ok=True)
    path = args.state_dir / f"{args.channel}.json"
    with (args.state_dir / f"{args.channel}.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            apply_channel(args, path)
        except (OSError, ValueError, KeyError, subprocess.SubprocessError):
            record_check(args, "failed")
            raise
        record_check(args, "ok")


def record_check(args, status):
    payload = {"timestamp": time.time(), "status": status}
    state_write(args.state_dir / f"{args.channel}-check.json", payload)
    # Whitelist fields, and bound the history without reading environment/configuration.
    path = args.state_dir / f"{args.channel}-history.json"
    previous = json.loads(path.read_text()) if path.exists() else []
    state = args.state_dir / f"{args.channel}.json"
    value = json.loads(state.read_text()) if state.exists() else {}
    active = value.get("active") or {}
    candidate = value.get("candidate") or {}
    sequence = max(value.get("processed", []), default=None) if args.channel == "simulations" else active.get("sequence")
    fields = {"sequence": sequence, "candidate": candidate.get("sequence"),
              "phase": value.get("phase"), "status": status}
    if not previous or any(fields[key] != previous[-1].get(key) for key in fields):
        event = {**payload, **fields}
        state_write(path, [*previous[-199:], event])


def apply_channel(args, path):
    state = json.loads(path.read_text()) if path.exists() else {}
    if args.channel == "platform":
        if state.get("phase") in ("recovery_required", "rolled_back", "prepare_failed"):
            require(args.retry, "Déploiement arrêté ; examiner le journal avant --retry.")
            state["phase"] = "migrating" if state["phase"] == "recovery_required" else "prepared"
            state_write(path, state)
        pending = state.get("candidate")
        if pending:
            deploy_platform(args, path, state, pending)
        current = (state.get("active") or {}).get("sequence", 0)
        for release in fetch_releases(args.channel, current):
            deploy_platform(args, path, state, release)
    else:
        failed = False
        for release in fetch_releases(args.channel, 0, state.get("processed", [])):
            try:
                install_simulations(args, release, state, path)
            except subprocess.SubprocessError:
                failed = True
                print(f"Release simulation {release['sequence']} en échec.", flush=True)
        require(not failed, "Au moins une release simulation sera retentée.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
        raise SystemExit(f"Déploiement interrompu : {error}") from None
