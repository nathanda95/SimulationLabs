"""Exercise the archive guard and rollback without a real deployment."""

import argparse
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import tarfile
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "deploy_content", Path(__file__).with_name("deploy-content.py")
)
content = importlib.util.module_from_spec(spec)
spec.loader.exec_module(content)


class ContentDeploymentTests(unittest.TestCase):
    def test_extract_rejects_escape_and_links(self):
        for name, kind in [("../escape", tarfile.REGTYPE), ("link", tarfile.SYMTYPE)]:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as work:
                root = Path(work)
                with tarfile.open(root / "package.tar.gz", "w:gz") as archive:
                    info = tarfile.TarInfo(name)
                    info.type = kind
                    archive.addfile(info, io.BytesIO())
                with self.assertRaises(ValueError):
                    content.extract(root / "package.tar.gz", root / "safe")

    def test_unhealthy_candidate_restores_previous_pointer(self):
        with tempfile.TemporaryDirectory() as work:
            storage = Path(work)
            previous = "sha256-" + "a" * 64
            candidate = "sha256-" + "b" * 64
            for name in (previous, candidate):
                (storage / name).mkdir()
                (storage / name / "catalog.json").write_text("{}")
            content.switch(storage, previous)
            (storage / "platform.json").write_text(json.dumps({
                "phase": "active", "active": {"images": {}}
            }))
            active = f"{content.STORAGE}/active"
            config = {"services": {"api": {
                "environment": {"EDITORIAL_ROOT": active,
                                "CATALOG_PATH": f"{active}/catalog.json",
                                "CATALOG_MODE": "production"},
                "volumes": [{"source": str(storage), "target": content.STORAGE}],
            }}}
            args = argparse.Namespace(state_dir=storage, editorial_storage=storage,
                                      env_file=storage / ".env", project="test",
                                      digest="sha256:" + "b" * 64, preview=False)
            with patch.object(content.subprocess, "check_output", return_value=json.dumps(config)), \
                 patch.object(content, "compose") as command, patch.object(content, "restart") as start:
                args.preview = True
                content.deploy(args)
                self.assertEqual((storage / "active").readlink().name, previous)
                self.assertFalse(start.called)
                self.assertNotIn("--check-activation", command.call_args.args)
                args.preview = False
                command.side_effect = subprocess.CalledProcessError(1, ["catalog-plan"])
                with self.assertRaises(subprocess.CalledProcessError):
                    content.deploy(args)
                self.assertEqual((storage / "active").readlink().name, previous)
                self.assertFalse(start.called)

            call_log = []

            def restart(*_):
                selected = (storage / "active").readlink().name
                call_log.append(selected)
                if selected == candidate:
                    raise subprocess.CalledProcessError(1, ["compose"])

            with patch.object(content.subprocess, "check_output", return_value=json.dumps(config)), \
                 patch.object(content, "compose"), patch.object(content, "restart", side_effect=restart):
                with self.assertRaises(subprocess.CalledProcessError):
                    content.deploy(args)
            self.assertEqual(call_log, [candidate, previous])
            self.assertEqual((storage / "active").readlink().name, previous)
            self.assertFalse((storage / "content-pending.json").exists())


if __name__ == "__main__":
    unittest.main()
