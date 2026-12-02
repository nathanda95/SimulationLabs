import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import deploy
import monitor


class MonitorTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.args = SimpleNamespace(state_dir=self.root, storage=self.root,
                                    backup_destination=self.root, docker_storage=self.root,
                                    project="test", max_check_minutes=10, max_backup_hours=48,
                                    disk_percent=100, channel="platform")

    def test_detects_missed_run_low_disk_and_missing_backup(self):
        self.args.disk_percent = 1
        with patch.object(monitor, "docker_health", return_value={}):
            result = monitor.report(self.args, now=1000)
        self.assertIn("contrôle platform absent ou périmé", result["warnings"])
        self.assertIn("sauvegarde absente ou ancienne", result["warnings"])
        self.assertIn("seuil disque dépassé : state", result["warnings"])

    def test_reports_versions_without_credentials_or_extraneous_state(self):
        revision = "a" * 40
        self.root.joinpath("platform.json").write_text(json.dumps({
            "active": {"sequence": 25, "commit": revision, "token": "sentinelle"},
            "phase": "active", "secret": "sentinelle",
        }))
        self.root.joinpath("registry.json").write_text(json.dumps({
            "simulations": {"orbit": {"latest": revision, "versions": {revision: {}}}},
        }))
        self.root.joinpath("orbit", revision, "files").mkdir(parents=True)
        for channel in ("platform", "simulations"):
            self.args.channel = channel
            deploy.record_check(self.args, "ok")
        self.root.joinpath("simulationlabs-20261202T000000Z-123456abcdef.tar.gpg").touch()
        services = {name: {"health": "healthy", "exit": 0}
                    for name in ("web", "api", "db", "migrate")}
        with patch.object(monitor, "docker_health", return_value=services):
            services["migrate"]["status"] = "exited"
            data = monitor.report(self.args)
        self.assertEqual(data["warnings"], [])
        self.assertEqual(data["active"]["sequence"], 25)
        self.assertTrue(data["simulations"]["orbit"]["available"])
        self.assertNotIn("sentinelle", json.dumps(data))

    def test_history_is_deduplicated_and_bounded(self):
        self.root.joinpath("platform-history.json").write_text(json.dumps([
            {"sequence": index} for index in range(250)
        ]))
        deploy.record_check(self.args, "ok")
        before = self.root.joinpath("platform-history.json").read_text()
        self.assertEqual(len(json.loads(before)), 200)
        deploy.record_check(self.args, "ok")
        self.assertEqual(self.root.joinpath("platform-history.json").read_text(), before)
        deploy.record_check(self.args, "failed")
        result = json.loads(self.root.joinpath("platform-history.json").read_text())
        self.assertEqual(result[-1]["status"], "failed")


if __name__ == "__main__":
    unittest.main()
