import io
from pathlib import Path
import tarfile
import tempfile
import unittest

from oci import scan


class BundleTest(unittest.TestCase):
    def make_archive(self, path, entries):
        with tarfile.open(path, "w:gz") as archive:
            for name, kind in entries:
                member = tarfile.TarInfo(name)
                member.type = kind
                if kind == tarfile.REGTYPE:
                    member.size = 3
                    archive.addfile(member, io.BytesIO(b"abc"))
                else:
                    archive.addfile(member)

    def test_extracts_only_regular_indexed_assets(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            archive = root / "bundle.tar.gz"
            self.make_archive(archive, [("./nested/asset.txt", tarfile.REGTYPE)])
            self.assertEqual(scan(archive), scan(archive, root / "out"))
            self.assertEqual((root / "out/nested/asset.txt").read_bytes(), b"abc")

    def test_rejects_traversal_links_and_duplicates(self):
        cases = [
            [("../asset.txt", tarfile.REGTYPE)],
            [("alias", tarfile.SYMTYPE)],
            [("alias", tarfile.LNKTYPE)],
            [("file", tarfile.REGTYPE), ("./file", tarfile.REGTYPE)],
        ]
        for entries in cases:
            with self.subTest(entries=entries), tempfile.TemporaryDirectory() as work:
                archive = Path(work) / "bundle.tar.gz"
                self.make_archive(archive, entries)
                with self.assertRaises(ValueError):
                    scan(archive)

    def test_refuses_corrupt_archive(self):
        with tempfile.TemporaryDirectory() as work:
            archive = Path(work) / "bundle.tar.gz"
            archive.write_bytes(b"invalid")
            with self.assertRaises((tarfile.TarError, OSError)):
                scan(archive)


if __name__ == "__main__":
    unittest.main()
