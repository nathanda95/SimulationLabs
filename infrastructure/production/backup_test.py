import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest

from backup import check_references, checksum, unpack


class RestoreContractTest(unittest.TestCase):
    def package(self, root, entries):
        path = root / "backup.tar"
        with tarfile.open(path, "w") as archive:
            for name, data in entries.items():
                member = tarfile.TarInfo(name)
                member.size = len(data)
                archive.addfile(member, io.BytesIO(data))
        return path

    def test_refuses_a_mismatched_checksum(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            sample = root / "expected"
            sample.write_bytes(b"snapshot original")
            metadata = {"schema": 1, "files": {"postgres.dump": checksum(sample)}, "museumRefs": []}
            archive = self.package(root, {
                "postgres.dump": b"snapshot incomplet",
                "manifest.json": json.dumps(metadata).encode(),
            })
            with self.assertRaisesRegex(ValueError, "Checksums invalides"):
                unpack(archive, root / "out")

    def test_refuses_an_unexpected_archive_path(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            archive = self.package(root, {"unexpected.txt": b"unrelated"})
            with self.assertRaisesRegex(ValueError, "Entrée inattendue"):
                unpack(archive, root / "out")

    def test_verifies_historical_identity(self):
        with tempfile.TemporaryDirectory() as work:
            storage = Path(work)
            commit = "1" * 40
            digest = "sha256:" + "2" * 64
            (storage / "registry.json").write_text(json.dumps({
                "simulations": {"demo": {"versions": {commit: {"digest": digest}}}}
            }))
            check_references([f"simulation:demo:{commit}:{digest}"], storage)
            with self.assertRaisesRegex(ValueError, "Référence historique absente"):
                check_references([f"simulation:demo:{'3' * 40}:{digest}"], storage)


if __name__ == "__main__":
    unittest.main()
