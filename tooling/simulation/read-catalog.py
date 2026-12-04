"""Read only the catalogue from a digest-pinned editorial artifact."""
import sys
import tarfile
from pathlib import Path

archive, output = map(Path, sys.argv[1:])
with tarfile.open(archive, "r:gz") as source:
    candidates = [entry for entry in source if entry.name.removeprefix("./") == "catalog.json"]
    if len(candidates) != 1 or not candidates[0].isfile() or not 0 < candidates[0].size <= 8 * 1024 * 1024:
        raise SystemExit("Catalogue éditorial absent ou invalide.")
    with source.extractfile(candidates[0]) as stream:
        output.write_bytes(stream.read())
