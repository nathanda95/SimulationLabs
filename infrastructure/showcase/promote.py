"""Promote or restore an immutable Showcase image in its dedicated Compose project."""

import argparse
import fcntl
import json
import os
from pathlib import Path
import re
import subprocess
import sys

FILES = Path(__file__).resolve().parent
sys.path.insert(0, str(FILES.parent / "production"))

from deploy import state_write

IMAGE_REPOSITORY = "ghcr.io/nathanda95/simulationlabs-showcase"


def image_ref(value):
    if not isinstance(value, str) or not re.fullmatch(
        re.escape(IMAGE_REPOSITORY) + r"@sha256:[a-f0-9]{64}", value
    ):
        raise ValueError("Une référence Showcase par digest est requise.")
    return value


def compose(args, image, *command):
    env = dict(os.environ, SHOWCASE_IMAGE=image, SHOWCASE_PORT=str(args.port))
    subprocess.run(
        [
            "docker", "compose", "--env-file", "/dev/null", "-p", args.project,
            "-f", FILES / "compose.yml", *command,
        ],
        env=env, stdin=subprocess.DEVNULL, check=True,
    )


def activate(args, image):
    compose(
        args, image, "up", "-d", "--no-build", "--pull", "never",
        "--wait", "--wait-timeout", str(args.wait), "showcase",
    )


def promote(args, state_path):
    state = json.loads(state_path.read_text()) if state_path.exists() else {}
    active = state.get("active")
    pending = state.get("candidate")
    previous = state.get("previous")
    for value in (active, pending, previous):
        if value is not None:
            image_ref(value)
    if pending and not args.rollback and args.image != pending:
        raise ValueError("Reprendre le candidat en cours ou demander --rollback.")

    target = image_ref((active if pending else previous) if args.rollback else args.image)
    subprocess.run(["docker", "pull", target], stdin=subprocess.DEVNULL, check=True)
    state.update(candidate=target, phase="checking")
    state_write(state_path, state)

    try:
        activate(args, target)
    except (OSError, subprocess.SubprocessError):
        state.update(phase="recovery_required")
        state_write(state_path, state)
        if active and active != target:
            activate(args, active)
            state.update(phase="rolled_back", failed=target)
        else:
            compose(args, target, "stop", "showcase")
            state.update(phase="stopped", failed=target)
        state.pop("candidate")
        state_write(state_path, state)
        raise

    state.update(active=target, phase="active")
    if target != active:
        state.update(previous=active)
    state.pop("candidate")
    state_write(state_path, state)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    selector = parser.add_mutually_exclusive_group(required=True)
    selector.add_argument("--image")
    selector.add_argument("--rollback", action="store_true")
    parser.add_argument("--state-dir", type=Path, required=True)
    parser.add_argument("--project", default="simulationlabs-showcase")
    parser.add_argument("--port", type=int, default=18082)
    parser.add_argument("--wait", type=int, default=60)
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535 or not 1 <= args.wait <= 300:
        parser.error("Port ou délai d’attente hors plage.")
    if not re.fullmatch(r"simulationlabs-showcase(?:-[a-z0-9]+)*", args.project):
        parser.error("Utiliser un projet Compose dédié à Showcase.")
    os.umask(0o077)
    args.state_dir.mkdir(parents=True, exist_ok=True)
    with (args.state_dir / "showcase.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        promote(args, args.state_dir / "showcase.json")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.SubprocessError) as error:
        sys.exit(f"Showcase : {error}")
