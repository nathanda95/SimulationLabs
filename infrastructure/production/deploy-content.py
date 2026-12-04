"""Install a private editorial artifact using the currently active API image."""

import argparse
import fcntl
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import tarfile
import tempfile

from deploy import DIGEST, NAMESPACE, compose, require, run, state_write

STORAGE = "/var/lib/simulation-labs/content"


def extract(archive, destination):
    seen = set()
    total = 0
    with tarfile.open(archive, "r:gz") as source:
        for index, item in enumerate(source):
            path = PurePosixPath(item.name)
            require(index < 20000 and not path.is_absolute()
                    and all(re.fullmatch(r"[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9]+)?", part)
                            for part in path.parts)
                    and (item.isfile() or item.isdir()) and path not in seen
                    and (path.parts or item.isdir()),
                    "Entrée éditoriale invalide.")
            seen.add(path)
            total += item.size
            require(total <= 256 * 1024 * 1024, "Archive éditoriale trop grande.")
            target = destination.joinpath(*path.parts)
            if item.isdir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with source.extractfile(item) as payload, target.open("xb") as output:
                    shutil.copyfileobj(payload, output)


def switch(storage, selected):
    with tempfile.TemporaryDirectory(dir=storage) as staging:
        pointer = Path(staging) / "pointer"
        pointer.symlink_to(selected)
        pointer.replace(storage / "active")


def deploy(args):
    with (args.state_dir / "platform.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        state = json.loads((args.state_dir / "platform.json").read_text())
        require(state.get("phase") == "active" and not state.get("candidate"),
                "Une release plateforme stable est requise.")
        release = state["active"]
        storage = args.editorial_storage.resolve(strict=True)
        require(storage.is_dir() and not (storage.stat().st_mode & stat.S_IWOTH),
                "Stockage éditorial invalide.")
        active = storage / "active"
        pending = args.state_dir / "content-pending.json"
        if pending.exists():
            require(not args.preview, "Une activation éditoriale interrompue doit être reprise avant l’aperçu.")
            recovery = json.loads(pending.read_text())["previous"]
            require(re.fullmatch(r"sha256-[a-f0-9]{64}", recovery)
                    and (storage / recovery / "catalog.json").is_file(), "Repli éditorial invalide.")
            switch(storage, recovery)
            restart(args, release)
            pending.unlink()
        previous = os.readlink(active) if active.is_symlink() else None
        require(previous and re.fullmatch(r"sha256-[a-f0-9]{64}", previous)
                and (storage / previous / "catalog.json").is_file(),
                "Une version éditoriale de repli vérifiée est requise.")
        config = subprocess.check_output(
            ["docker", "compose", "--env-file", args.env_file, "-p", args.project,
             "-f", Path(__file__).with_name("compose.yml"), "config", "--format", "json"],
            text=True,
        )
        api = json.loads(config)["services"]["api"]
        expected_path = f"{STORAGE}/active"
        require(api["environment"].get("EDITORIAL_ROOT") == expected_path
                and api["environment"].get("CATALOG_PATH") == f"{expected_path}/catalog.json"
                and api["environment"].get("CATALOG_MODE") == "production"
                and any(volume.get("target") == STORAGE and volume.get("source") == str(storage)
                        for volume in api["volumes"]),
                "Configurer le montage et les chemins éditoriaux dans Compose.")
        digest = args.digest
        name = digest.replace(":", "-")
        version = storage / name
        require(not version.is_symlink(), "Version éditoriale invalide.")
        if not version.exists():
            with tempfile.TemporaryDirectory(dir=storage) as scratch:
                download = Path(scratch) / "download"
                candidate = Path(scratch) / "candidate"
                download.mkdir()
                candidate.mkdir()
                run(["oras", "pull", "--output", download, NAMESPACE + "content-releases@" + digest],
                    stdin=subprocess.DEVNULL)
                archive = download / "content.tar.gz"
                require(archive.is_file() and not archive.is_symlink()
                        and archive.stat().st_size <= 256 * 1024 * 1024, "Archive éditoriale invalide.")
                extract(archive, candidate)
                candidate.rename(version)
        command = ["node", "apps/api/dist/commands/catalog-plan.js",
                   "--candidate", f"{STORAGE}/{name}"]
        if not args.preview:
            command.append("--check-activation")
        compose(args, release, "run", "--rm", "--no-deps", "--pull", "never", "api", *command)
        if args.preview:
            return
        state_write(pending, {"previous": previous})
        switch(storage, name)
        try:
            restart(args, release)
        except (OSError, ValueError, subprocess.SubprocessError):
            switch(storage, previous)
            restart(args, release)
            pending.unlink()
            raise
        pending.unlink()


def restart(args, release):
    compose(args, release, "up", "-d", "--no-build", "--pull", "never",
            "--no-deps", "--force-recreate", "--wait", "--wait-timeout", "120", "api")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--digest", required=True)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--project", required=True)
    for option in ("env-file", "state-dir", "editorial-storage"):
        parser.add_argument("--" + option, required=True, type=Path)
    arguments = parser.parse_args()
    require(re.fullmatch(DIGEST, arguments.digest), "Digest OCI invalide.")
    os.umask(0o022)
    deploy(arguments)
