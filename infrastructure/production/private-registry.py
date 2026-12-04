"""Require a private GHCR package and optionally create a harmless bootstrap marker."""

import argparse
from pathlib import Path
import re
import subprocess
import tempfile
import urllib.error
import urllib.parse
import urllib.request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--bootstrap", action="store_true")
parser.add_argument("names", nargs="+")
args = parser.parse_args()
for name in args.names:
    if not re.fullmatch(r"simulationlabs-[a-z0-9-]+", name):
        raise SystemExit("Nom de package invalide.")
    path = "nathanda95/" + name
    reference = f"ghcr.io/{path}:bootstrap"
    resolved = subprocess.run(["oras", "resolve", reference], capture_output=True, text=True)
    if resolved.returncode:
        if not args.bootstrap or not re.search(r"not found|manifest unknown|name unknown|denied|unauthorized", resolved.stderr, re.I):
            raise SystemExit(f"Impossible de vérifier le marqueur pour {name}.")
        with tempfile.TemporaryDirectory() as output:
            Path(output, "bootstrap.txt").write_text("SimulationLabs bootstrap\n")
            subprocess.run(["oras", "push", reference,
                            "--artifact-type", "application/vnd.simulationlabs.bootstrap.v1",
                            "--annotation", "org.opencontainers.image.source=https://github.com/nathanda95/SimulationLabs",
                            "bootstrap.txt:text/plain"], cwd=output, check=True)
    query = urllib.parse.urlencode({"service": "ghcr.io", "scope": f"repository:{path}:pull"})
    try:
        with urllib.request.urlopen(f"https://ghcr.io/token?{query}", timeout=15):
            raise SystemExit(f"Publication refusée : {name} accorde un jeton de lecture anonyme.")
    except urllib.error.HTTPError as error:
        if error.code not in (401, 403):
            raise
