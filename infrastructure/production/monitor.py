"""Report local deployment health without printing configuration or credentials."""

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import shutil
import subprocess
import time

BACKUP = re.compile(r"simulationlabs-\d{8}T\d{6}Z-[a-f0-9]{12}\.tar\.gpg")
STATES = {"prepared", "migrating", "active", "rolled_back", "recovery_required",
          "prepare_failed", "ok", "failed"}
SERVICES = {"api", "web", "db", "migrate"}


def load(path):
    try:
        return json.loads(path.read_text())
    except FileNotFoundError:
        return {}


def release(value):
    sequence, commit = value.get("sequence"), value.get("commit")
    if type(sequence) is int and isinstance(commit, str) and re.fullmatch(r"[a-f0-9]{40}", commit):
        return {"sequence": sequence, "commit": commit}
    return None


def docker_health(project):
    ids = subprocess.run(
        ["docker", "ps", "-aq", "--filter", f"label=com.docker.compose.project={project}"],
        check=True, stdout=subprocess.PIPE, text=True,
    ).stdout.split()
    if not ids:
        return {}
    template = '{{ index .Config.Labels "com.docker.compose.service" }} {{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}} {{.State.ExitCode}}'
    rows = subprocess.run(["docker", "inspect", "--format", template, *ids], check=True,
                          stdout=subprocess.PIPE, text=True).stdout.splitlines()
    result = {}
    for row in rows:
        service, status, health, code = row.split()
        if service in SERVICES:
            result[service] = {"status": status, "health": health, "exit": int(code)}
    return result


def report(args, now=None):
    now = time.time() if now is None else now
    warnings = []
    state = load(args.state_dir / "platform.json")
    services = docker_health(args.project)
    for service in ("db", "api", "web"):
        if services.get(service, {}).get("health") != "healthy":
            warnings.append(f"{service} indisponible")
    if services.get("migrate", {}).get("status") != "exited" or services["migrate"]["exit"] != 0:
        warnings.append("migration sans succès confirmé")

    checks = {}
    for channel in ("platform", "simulations"):
        check = load(args.state_dir / f"{channel}-check.json")
        timestamp = check.get("timestamp")
        if type(timestamp) not in (int, float) or now - timestamp > args.max_check_minutes * 60:
            warnings.append(f"contrôle {channel} absent ou périmé")
        status = check.get("status")
        if status == "failed":
            warnings.append(f"dernier contrôle {channel} en échec")
        checks[channel] = {"status": status if status in STATES else None,
                           "timestamp": timestamp if type(timestamp) in (int, float) else None}
    phase = state.get("phase")
    if phase != "active":
        warnings.append("état plateforme à examiner")

    registry = load(args.storage / "registry.json").get("simulations", {})
    simulations = {}
    for identifier, item in registry.items():
        revision = item.get("latest")
        if not (re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", identifier)
                and isinstance(revision, str) and re.fullmatch(r"[a-f0-9]{40}", revision)):
            continue
        versions = item.get("versions", {})
        available = revision in versions and (args.storage / identifier / revision / "files").is_dir()
        simulations[identifier] = {"commit": revision, "versions": len(versions), "available": available}
        if not available:
            warnings.append(f"simulation indisponible : {identifier}")

    try:
        copies = [path.stat().st_mtime for path in args.backup_destination.iterdir()
                  if BACKUP.fullmatch(path.name) and not path.is_symlink() and path.is_file()]
    except OSError:
        copies = []
    last_backup = max(copies, default=None)
    if last_backup is None or now - last_backup > args.max_backup_hours * 3600:
        warnings.append("sauvegarde absente ou ancienne")

    disks = {}
    for name, path in (("state", args.state_dir), ("simulations", args.storage),
                       ("backups", args.backup_destination),
                       ("docker", args.docker_storage)):
        try:
            usage = shutil.disk_usage(path)
        except OSError:
            warnings.append(f"stockage inaccessible : {name}")
            continue
        percent = round(100 * usage.used / usage.total, 1)
        disks[name] = {"used_percent": percent, "free_bytes": usage.free}
        if percent >= args.disk_percent:
            warnings.append(f"seuil disque dépassé : {name}")
    stamp = datetime.fromtimestamp(last_backup, timezone.utc).isoformat() if last_backup else None
    return {"phase": phase if phase in STATES else None,
            "active": release(state.get("active") or {}),
            "previous": release(state.get("previous") or {}),
            "services": services, "checks": checks, "simulations": simulations,
            "last_backup": stamp, "disk": disks, "warnings": warnings}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True)
    for flag in ("state-dir", "storage", "backup-destination", "docker-storage"):
        parser.add_argument("--" + flag, type=Path, required=True)
    parser.add_argument("--disk-percent", type=float, default=85)
    parser.add_argument("--max-backup-hours", type=float, default=48)
    parser.add_argument("--max-check-minutes", type=float, default=10)
    args = parser.parse_args()
    if not (0 < args.disk_percent <= 100 and args.max_backup_hours > 0 and args.max_check_minutes > 0):
        parser.error("Seuils invalides.")
    try:
        output = report(args)
    except (OSError, ValueError, TypeError, AttributeError, subprocess.SubprocessError):
        print('{"warnings":["diagnostic indisponible"]}')
        return 2
    print(json.dumps(output, ensure_ascii=False))
    return 1 if output["warnings"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
