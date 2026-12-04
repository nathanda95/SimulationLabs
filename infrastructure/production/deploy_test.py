import fcntl
import json
from pathlib import Path
from subprocess import CalledProcessError, SubprocessError, run
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import deploy


def release(sequence, schema="a"):
    return {"schemaVersion": 1, "channel": "platform", "sequence": sequence,
            "commit": "f" * 40, "schemaDigest": "sha256:" + schema * 64,
            "images": {name: deploy.NAMESPACE + name + "@sha256:" + "b" * 64
                       for name in ("api", "web")}}


class DeploymentTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.path = Path(temporary.name, "state.json")
        self.args = SimpleNamespace(project="test", env_file=".env", storage="/store",
                                    backup_destination="/backup", key_file="/key",
                                    backup_existing=False)

    def test_requires_exact_digest_and_sequence(self):
        candidate = release(4)
        self.assertEqual(deploy.checked_release(candidate, "platform", 4), candidate)
        with self.assertRaises(ValueError):
            deploy.checked_release(candidate, "platform", 3)
        candidate["images"]["api"] = "project:latest"
        with self.assertRaises(ValueError):
            deploy.checked_release(candidate, "platform", 4)

    def test_simulations_accept_shared_private_registry_and_legacy_refs(self):
        digest = "@sha256:" + "b" * 64
        bundle = {"id": "exp-001", "ref": deploy.NAMESPACE + "exp-001" + digest}
        candidate = {"schemaVersion": 1, "channel": "simulations", "sequence": 4,
                     "commit": "a" * 40, "bundles": [bundle]}
        self.assertEqual(deploy.checked_release(candidate, "simulations", 4), candidate)
        bundle["ref"] = deploy.NAMESPACE + "simulations-releases" + digest
        self.assertEqual(deploy.checked_release(candidate, "simulations", 4), candidate)
        bundle["ref"] = deploy.NAMESPACE + "exp-002" + digest
        with self.assertRaises(ValueError):
            deploy.checked_release(candidate, "simulations", 4)

    def test_running_channel_excludes_second_process(self):
        with (self.path.parent / "simulations.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            result = run([sys.executable, deploy.__file__, "simulations", "--project", "test",
                          "--env-file", ".env", "--storage", "/unused",
                          "--state-dir", str(self.path.parent)], capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Déploiement interrompu", result.stderr)
        self.assertFalse((self.path.parent / "simulations.json").exists())

    def test_late_simulation_feeds_remain_eligible(self):
        calls = []

        def capture(*args):
            if "tags" in args:
                return "bootstrap\nrun-12\nrun-7\nrun-10"
            calls.append(args[-1])
            return "sha256:" + "8" * 64

        def pull(argv, **kwargs):
            sequence = int(calls[-1].split("run-")[-1])
            Path(argv[3], "release.json").write_text(json.dumps({
                "schemaVersion": 1, "channel": "simulations", "sequence": sequence,
                "commit": "f" * 40, "bundles": [],
            }))

        with patch.object(deploy, "capture", side_effect=capture), \
             patch.object(deploy, "run", side_effect=pull):
            sequences = [item["sequence"] for item in deploy.fetch_releases("simulations", 0, [10])]
        self.assertEqual(sequences, [7, 12])

    def test_backup_before_apply_and_commit_after_health(self):
        active, candidate = release(1), release(2)
        state = {"active": active}
        events = []
        with patch.object(deploy, "run"), patch.object(deploy, "sql", return_value="t"),              patch.object(deploy, "capture", side_effect=lambda *a: events.append("backup") or "archive"),              patch.object(deploy, "compose", side_effect=lambda a, r, *c: events.append((r, c[0]))):
            deploy.deploy_platform(self.args, self.path, state, candidate)
        self.assertLess(events.index("backup"), events.index((candidate, "up")))
        self.assertEqual(json.loads(self.path.read_text())["previous"], active)
        self.assertEqual(state["active"], candidate)

    def test_resume_and_prevent_incompatible_rollback(self):
        for same_schema in (True, False):
            with self.subTest(same_schema=same_schema):
                active, candidate = release(1), release(2, "a" if same_schema else "b")
                state = {"active": active, "candidate": candidate, "phase": "migrating"}
                commands = []

                def compose(args, selected, *command):
                    commands.append((selected, command[0]))
                    if selected == candidate and command[0] == "up":
                        raise CalledProcessError(1, "compose")

                with patch.object(deploy, "compose", side_effect=compose),                      patch.object(deploy, "capture") as backup:
                    with self.assertRaises(CalledProcessError):
                        deploy.deploy_platform(self.args, self.path, state, candidate)
                    backup.assert_not_called()
                self.assertEqual(state["active"], active)
                self.assertEqual(state["phase"], "rolled_back" if same_schema else "recovery_required")
                self.assertEqual((active, "up") in commands, same_schema)

    def test_failed_bundle_does_not_block_independent_bundle(self):
        state = {"versions": {"newer": 9}}
        release_item = {"sequence": 8, "commit": "f" * 40, "bundles": [
            {"id": "newer", "ref": "unused"}, {"id": "broken", "ref": "bad"},
            {"id": "working", "ref": "good"},
        ]}
        calls = []

        def install(command, **_):
            calls.append(command[-1])
            if command[-1] == "bad":
                raise CalledProcessError(1, "oci")

        with patch.object(deploy, "run", side_effect=install):
            with self.assertRaises(SubprocessError):
                deploy.install_simulations(self.args, release_item, state, self.path)
        self.assertEqual(calls, ["bad", "good"])
        self.assertEqual(state["versions"], {"newer": 9, "working": 8})
        self.assertNotIn("processed", state)


if __name__ == "__main__":
    unittest.main()
