"""Require a pre-created GHCR package and deny publication if anonymous pull works."""

import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

for name in sys.argv[1:]:
    if not re.fullmatch(r"simulationlabs-[a-z0-9-]+", name):
        raise SystemExit("Nom de package invalide.")
    path = "nathanda95/" + name
    subprocess.run(["oras", "resolve", f"ghcr.io/{path}:bootstrap"],
                   check=True, stdout=subprocess.DEVNULL)
    query = urllib.parse.urlencode({"service": "ghcr.io", "scope": f"repository:{path}:pull"})
    try:
        with urllib.request.urlopen(f"https://ghcr.io/token?{query}", timeout=15):
            raise SystemExit(f"Publication refusée : {name} accorde un jeton de lecture anonyme.")
    except urllib.error.HTTPError as error:
        if error.code not in (401, 403):
            raise
