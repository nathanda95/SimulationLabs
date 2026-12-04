"""Package and install simulation bundles without executing their contents."""

import argparse
import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import tempfile

ARTIFACT = "application/vnd.simulationlabs.web.v1"
RELEASE_REPO = "ghcr.io/nathanda95/simulationlabs-simulations-releases"
SLUG = r"[a-z0-9]+(?:-[a-z0-9]+)*"
SHA = r"[a-f0-9]{40}"
DIGEST = r"sha256:[a-f0-9]{64}"
SAFE_PATH = r"[A-Za-z0-9_-][A-Za-z0-9_.-]*(?:/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*"
MAX_BYTES = 512 * 1024 * 1024


def require(condition, message):
    if not condition:
        raise ValueError(message)


def matches(pattern, value):
    return isinstance(value, str) and re.fullmatch(pattern, value) is not None


def scan(archive, destination=None):
    """Validate tar entries and compute a content index; never use extractall."""
    files, seen = {}, set()
    total = 0
    with tarfile.open(archive, "r|gz") as source:
        for member in source:
            name = member.name.removeprefix("./").rstrip("/")
            if name in ("", ".") and member.isdir():
                continue
            require(matches(SAFE_PATH, name) and name not in seen, "Chemin archive refusé.")
            seen.add(name)
            require(len(seen) <= 20000, "Budget du bundle dépassé.")
            require(member.isdir() or member.isfile(), "Type archive refusé.")
            if member.isdir():
                continue
            total += member.size
            require(0 <= total <= MAX_BYTES, "Budget du bundle dépassé.")
            path = destination / name if destination else None
            if path:
                path.parent.mkdir(parents=True, exist_ok=True)
            digest = hashlib.sha256()
            with source.extractfile(member) as content:
                if path:
                    with path.open("xb") as target:
                        os.fchmod(target.fileno(), 0o644)
                        for chunk in iter(lambda: content.read(1024 * 1024), b""):
                            digest.update(chunk)
                            target.write(chunk)
                        target.flush()
                        os.fsync(target.fileno())
                else:
                    for chunk in iter(lambda: content.read(1024 * 1024), b""):
                        digest.update(chunk)
            files[name] = {"size": member.size, "sha256": digest.hexdigest()}
    for name in files:
        require(not any(str(parent) in files for parent in Path(name).parents), "Collision de chemins.")
    return files


def metadata(args):
    manifest = json.loads(args.project.read_text())
    require(manifest["status"] == "ready" or args.fixture, "Projet non publiable.")
    value = {
        "schemaVersion": 1, "id": manifest["id"], "worldId": manifest["worldId"],
        "commit": args.commit, "entrypoint": manifest["build"]["entrypoint"],
        "publishedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "source": "https://github.com/nathanda95/SimulationLabs",
        "toolchain": "Emscripten 3.1.74", "fixture": args.fixture,
        "files": scan(args.bundle),
    }
    check_metadata(value)
    return value


def check_metadata(meta):
    require(meta["schemaVersion"] == 1 and matches(SLUG, meta["id"]) and
            matches(SLUG, meta["worldId"]) and matches(SHA, meta["commit"]),
            "Identité du bundle invalide.")
    require(meta["source"] == "https://github.com/nathanda95/SimulationLabs" and
            type(meta["fixture"]) is bool and meta["toolchain"] == "Emscripten 3.1.74",
            "Provenance déclarée invalide.")
    require(datetime.datetime.fromisoformat(meta["publishedAt"]).utcoffset() ==
            datetime.timedelta(0), "Date UTC attendue.")
    files = meta["files"]
    require(matches(SAFE_PATH, meta["entrypoint"]) and meta["entrypoint"].endswith(".html")
            and files.get(meta["entrypoint"], {}).get("size", 0) > 0, "Entrée Web absente.")
    require(all(any(name.endswith(ext) and entry["size"] > 0
                    for name, entry in files.items()) for ext in (".js", ".wasm")),
            "JavaScript ou WASM absent.")


def oras(*args, capture=False, cwd=None):
    return subprocess.run(["oras", *map(str, args)], check=True, text=True,
                          capture_output=capture, cwd=cwd).stdout


def publish(args):
    value = metadata(args)
    flags = ["--oci-layout"] if args.layout else []
    if args.layout:
        location, separator, tag = args.ref.rpartition(":")
        require(separator and location and tag, "Fournir le chemin du layout et un tag.")
        args.ref = f"{Path(location).resolve()}:{tag}"
    else:
        allowed = {
            f"ghcr.io/nathanda95/simulationlabs-{value['id']}:{value['commit']}",
            f"{RELEASE_REPO}:build-{value['id']}-{value['commit']}",
        }
        require(not args.fixture and args.ref in allowed,
                "Destination GHCR ou éligibilité invalide.")
    with tempfile.TemporaryDirectory() as work:
        root = Path(work)
        shutil.copyfile(args.bundle, root / "bundle.tar.gz")
        (root / "metadata.json").write_text(json.dumps(value))
        if not args.layout:
            try:
                current = oras("resolve", args.ref, capture=True).strip()
            except subprocess.CalledProcessError as error:
                require("not found" in error.stderr.lower(), "Impossible de vérifier le tag GHCR.")
            else:
                require(matches(DIGEST, current), "Digest GHCR invalide.")
                print(current)
                return
        output = oras("push", *flags, "--artifact-type", ARTIFACT, "--format", "json",
                      "--annotation", f"org.opencontainers.image.source={value['source']}",
                      "--annotation", f"org.opencontainers.image.revision={value['commit']}",
                      args.ref, "metadata.json:application/json",
                      "bundle.tar.gz:application/gzip", capture=True, cwd=root)
        print(json.loads(output)["digest"])


def atomic_json(path, value):
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as target:
        temp = Path(target.name)
        os.fchmod(target.fileno(), 0o644)
        json.dump(value, target)
        target.flush()
        os.fsync(target.fileno())
    os.replace(temp, path)
    sync_dir(path.parent)


def sync_dir(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def registry(root):
    path = root / "registry.json"
    if path.exists():
        value = json.loads(path.read_text())
        require(value["schemaVersion"] == 1, "Version de registre inconnue.")
        return value
    return {"schemaVersion": 1, "simulations": {}}


def install(args):
    require(matches(SLUG, args.id) and matches(SHA, args.commit), "ID ou SHA Git invalide.")
    repo, sep, digest = args.ref.rpartition("@")
    require(sep and matches(DIGEST, digest), "Une référence OCI par digest est obligatoire.")
    flags = ["--oci-layout"] if args.layout else []
    require(args.layout or repo in {RELEASE_REPO, f"ghcr.io/nathanda95/simulationlabs-{args.id}"},
            "Dépôt OCI non autorisé.")
    reference = str(Path(repo).resolve()) + "@" + digest if args.layout else args.ref
    args.root.mkdir(parents=True, exist_ok=True)
    with (args.root / ".install.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        for interrupted in args.root.glob(".staging-*"):
            if interrupted.is_dir() and not interrupted.is_symlink():
                shutil.rmtree(interrupted)
        with tempfile.TemporaryDirectory(prefix=".staging-", dir=args.root) as tmp:
            stage = Path(tmp)
            manifest_file = stage / "oci-manifest.json"
            oras("manifest", "fetch", *flags, "--output", manifest_file, reference, capture=True)
            raw = manifest_file.read_bytes()
            require("sha256:" + hashlib.sha256(raw).hexdigest() == digest, "Digest OCI invalide.")
            descriptor = json.loads(raw)
            require(descriptor.get("artifactType") == ARTIFACT and len(descriptor["layers"]) == 2,
                    "Type OCI inattendu.")
            annotations = descriptor.get("annotations", {})
            require(annotations.get("org.opencontainers.image.source") ==
                    "https://github.com/nathanda95/SimulationLabs" and
                    annotations.get("org.opencontainers.image.revision") == args.commit,
                    "Provenance OCI inattendue.")
            expected = {"metadata.json": 8 * 1024 * 1024, "bundle.tar.gz": MAX_BYTES}
            require({layer["annotations"]["org.opencontainers.image.title"] for layer in descriptor["layers"]}
                    == set(expected), "Couches OCI inattendues.")
            require(all(0 < layer["size"] <= expected[layer["annotations"]["org.opencontainers.image.title"]]
                        for layer in descriptor["layers"]), "Couches OCI hors budget.")
            oras("pull", *flags, "--output", stage, reference)
            value = json.loads((stage / "metadata.json").read_text())
            check_metadata(value)
            require(value["id"] == args.id and value["commit"] == args.commit and
                    (not value["fixture"] or args.layout), "Identité du bundle inattendue.")
            extracted = stage / "files"
            extracted.mkdir()
            require(scan(stage / "bundle.tar.gz", extracted) == value["files"], "Index d’intégrité incohérent.")
            for folder, _, _ in os.walk(extracted, topdown=False):
                os.chmod(folder, 0o755)
                sync_dir(Path(folder))
            data = registry(args.root)
            simulation = data["simulations"].setdefault(args.id, {"latest": None, "versions": {}})
            known = simulation["versions"].get(args.commit)
            require(not known or known["digest"] == digest, "SHA déjà associé à un autre digest.")
            parent = args.root / args.id
            if not parent.exists():
                parent.mkdir()
                parent.chmod(0o755)
                sync_dir(args.root)
            version = parent / args.commit
            atomic_json(stage / "version.json", {"digest": digest})
            if version.exists():
                require(json.loads((version / "version.json").read_text())["digest"] == digest,
                        "Version orpheline associée à un autre digest.")
            else:
                installed = stage / "installed"
                installed.mkdir()
                installed.chmod(0o755)
                extracted.rename(installed / "files")
                (stage / "version.json").rename(installed / "version.json")
                sync_dir(installed)
                installed.rename(version)
                sync_dir(parent)
            simulation["versions"][args.commit] = {**value, "digest": digest}
            if args.activate or simulation["latest"] is None:
                simulation["latest"] = args.commit
            atomic_json(args.root / "registry.json", data)


def activate(args):
    with (args.root / ".install.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        data = registry(args.root)
        require(matches(SLUG, args.id) and matches(SHA, args.commit), "Identité invalide.")
        version = data["simulations"][args.id]
        require(args.commit in version["versions"] and (args.root / args.id / args.commit / "files").is_dir(),
                "Version non installée.")
        version["latest"] = args.commit
        atomic_json(args.root / "registry.json", data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    producer = commands.add_parser("publish")
    producer.add_argument("--project", type=Path, required=True)
    producer.add_argument("--bundle", type=Path, required=True)
    producer.add_argument("--fixture", action="store_true")
    puller = commands.add_parser("install")
    puller.add_argument("--activate", action="store_true")
    toggle = commands.add_parser("activate")
    for command in (producer, puller, toggle):
        command.add_argument("--commit", required=True)
    for command in (producer, puller):
        command.add_argument("--ref", required=True)
        command.add_argument("--layout", action="store_true")
    for command in (puller, toggle):
        command.add_argument("--root", type=Path, required=True)
        command.add_argument("--id", required=True)
    args = parser.parse_args()
    {"install": install, "publish": publish, "activate": activate}[args.command](args)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, OSError, subprocess.SubprocessError, tarfile.TarError) as error:
        raise SystemExit(f"Échec OCI : {error}") from None
