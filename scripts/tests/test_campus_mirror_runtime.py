#!/usr/bin/env python3
"""Tests for campus mirror local CAS blob-store, incremental push, and activation."""

import ast
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
PUBLISH = ROOT / "scripts/runtime-release/publish-runtime.py"
ACTIVATE = ROOT / "scripts/runtime-release/activate-runtime.py"
MATERIALIZE = ROOT / "scripts/runtime-release/materialize-runtime.py"
DOCTOR = ROOT / "scripts/runtime-release/runtime-doctor.py"
REBUILD = ROOT / "scripts/runtime-release/rebuild-campus-blob-store.py"
PUBLISH_CAMPUS = ROOT / "scripts/runtime-release/publish-campus-runtime.py"
DEPLOY_SH = ROOT / "deploy/podman/deploy.sh"
BIND_LOCAL_SH = ROOT / "scripts/runtime-release/bind-runtime-local-blob-view-helper.sh"
SMOKE_SH = ROOT / "scripts/runtime-release/smoke-candidate-view.sh"
RELOAD_SH = ROOT / "scripts/runtime-release/reload-campus-consumers.sh"
SOURCE_REVISION = "dddddddddddddddddddddddddddddddddddddddd"


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def write_tree(root, files):
    for relative, body in files.items():
        path = root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(body, encoding="utf-8")


def run_json(command, expect_ok=True, env=None):
    result = subprocess.run(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        universal_newlines=True,
        env=env,
    )
    if expect_ok:
        if result.returncode != 0:
            raise AssertionError("command failed (%s): %s\nstderr:\n%s\nstdout:\n%s" % (
                result.returncode, " ".join(command), result.stderr, result.stdout
            ))
        return json.loads(result.stdout)
    if result.returncode == 0:
        raise AssertionError("expected failure but succeeded: %s\nstdout:\n%s" % (" ".join(command), result.stdout))
    return result


class CampusMirrorRuntimeTests(unittest.TestCase):
    def publish_oss_fixture(self, runtime, index, store, bootstrap):
        cmd = [
            sys.executable,
            str(PUBLISH),
            "--root", str(runtime),
            "--index", str(index),
            "--store-dir", str(store),
            "--source-revision", SOURCE_REVISION,
            "--skip-path-index",
        ]
        if bootstrap:
            cmd.append("--bootstrap")
        return run_json(cmd)

    def test_same_manifest_dual_target_equivalence_and_separate_receipts(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            oss_state = root / "oss-state"
            campus = root / "campus"
            write_tree(runtime, {
                "lessons/1-1/lesson.json": '{"id":"1-1","v":1}\n',
                "knowledge/cards/a.md": "# Card A\n",
                "lessons/1-1/media/poster.png": "png-bytes-1",
            })

            pub = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            release_id = pub["releaseId"]
            run_json([
                sys.executable, str(ACTIVATE),
                "--store-dir", str(oss_store),
                "--state-dir", str(oss_state),
                "--release-id", release_id,
                "--media-directory", str(oss_store / ".storage-state/public-teaching-media/current.json"),
                "--media-root", str(oss_store / "teaching-media/sha256"),
                "--sentinel", "lessons/1-1/lesson.json",
            ])

            campus_pub = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", release_id,
                "--blob-cache-dir", str(oss_store / "runtime/blobs/sha256"),
                "--root", str(runtime),
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            self.assertEqual(campus_pub["releaseId"], release_id)
            self.assertEqual(campus_pub["transferredBlobs"], 3)
            self.assertEqual(campus_pub["existingBlobs"], 0)
            self.assertTrue(campus_pub["activated"])

            oss_view = oss_state / "current"
            campus_view = campus / "data/runtime/blob-views/current"
            oss_manifest = json.loads((oss_view / ".act-runtime-release.v2.json").read_text(encoding="utf-8"))
            campus_manifest = json.loads((campus_view / ".act-runtime-release.v2.json").read_text(encoding="utf-8"))
            self.assertEqual(oss_manifest, campus_manifest)

            for item in oss_manifest["files"]:
                rel = item["path"]
                self.assertEqual(
                    sha256_bytes((oss_view / rel).read_bytes()),
                    sha256_bytes((campus_view / rel).read_bytes()),
                )

            oss_receipt = json.loads((oss_state / "act-runtime-active-receipt.json").read_text(encoding="utf-8"))
            campus_receipt = json.loads((campus / "data/runtime/act-runtime-active-receipt.json").read_text(encoding="utf-8"))
            campus_evidence = json.loads((campus / "data/runtime/campus-runtime-active-receipt.json").read_text(encoding="utf-8"))
            self.assertEqual(oss_receipt["selection"]["manifestSha256"], campus_receipt["selection"]["manifestSha256"])
            self.assertEqual(campus_evidence["schemaVersion"], "campus-runtime-activation-evidence.v1")
            self.assertEqual(campus_evidence["generation"], 1)
            self.assertEqual(campus_evidence["releaseId"], release_id)
            self.assertEqual(campus_evidence["transferredBlobs"], 3)

            # Confirm campus activation did not write campus evidence into OSS state.
            self.assertFalse((oss_state / "campus-runtime-active-receipt.json").exists())

    def test_repeated_incremental_sync_preserves_existing_blobs_and_mtime(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(runtime, {
                "lessons/1-1/lesson.json": '{"v":1}\n',
                "cards/keep-1.md": "keep-one\n",
                "cards/keep-2.md": "keep-two\n",
            })
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])

            keep1_sha = sha256_bytes(b"keep-one\n")
            keep2_sha = sha256_bytes(b"keep-two\n")
            blob_root = campus / "data/runtime/blob-store/sha256"
            before_stats = {
                keep1_sha: ((blob_root / keep1_sha).read_bytes(), (blob_root / keep1_sha).stat().st_mtime_ns),
                keep2_sha: ((blob_root / keep2_sha).read_bytes(), (blob_root / keep2_sha).stat().st_mtime_ns),
            }

            time.sleep(0.05)
            (runtime / "lessons/1-1/lesson.json").write_text('{"v":2}\n', encoding="utf-8")
            (runtime / "cards/new.md").write_text("brand-new\n", encoding="utf-8")
            second = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=False)
            campus_second = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            self.assertEqual(campus_second["existingBlobs"], 2)
            self.assertEqual(campus_second["transferredBlobs"], 2)
            self.assertEqual(campus_second["activation"]["previous"], first["releaseId"])
            self.assertEqual(campus_second["activation"]["current"], second["releaseId"])

            for digest, (orig_bytes, orig_mtime) in before_stats.items():
                self.assertEqual((blob_root / digest).read_bytes(), orig_bytes)
                self.assertEqual((blob_root / digest).stat().st_mtime_ns, orig_mtime)

            # Re-pushing the same release transfers zero blobs and does not rewrite manifest.
            repeat = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--publish-only",
                "--no-git-fallback",
            ])
            self.assertEqual(repeat["transferredBlobs"], 0)
            self.assertEqual(repeat["existingBlobs"], 4)
            self.assertFalse(repeat["manifestPushed"])

            # Re-activating the already-current release preserves previous=first.
            reactivated = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            self.assertEqual(reactivated["activation"]["current"], second["releaseId"])
            self.assertEqual(reactivated["activation"]["previous"], first["releaseId"])

    def test_tampered_and_truncated_blob_fail_closed_without_switching_pointer(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(runtime, {
                "lessons/1-1/lesson.json": '{"v":1}\n',
            })
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])

            time.sleep(0.02)
            (runtime / "lessons/1-1/lesson.json").write_text('{"v":2}\n', encoding="utf-8")
            second = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=False)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--publish-only",
                "--no-git-fallback",
            ])

            views_root = campus / "data/runtime/blob-views"
            receipt_path = campus / "data/runtime/act-runtime-active-receipt.json"
            before_pointer = os.readlink(str(views_root / "current"))
            before_receipt = receipt_path.read_text(encoding="utf-8")

            bad_sha = sha256_bytes(b'{"v":2}\n')
            bad_blob = campus / "data/runtime/blob-store/sha256" / bad_sha
            # Case 1: same-length tampering (1 byte flipped)
            bad_blob.write_bytes(b'{"v":9}\n')
            fail_tampered = run_json([
                sys.executable, str(ACTIVATE),
                "--store-dir", str(campus / "data"),
                "--state-dir", str(views_root),
                "--release-id", second["releaseId"],
                "--manifest", str(campus / "data/runtime/blob-releases" / second["releaseId"] / "manifest.json"),
                "--blob-root", str(campus / "data/runtime/blob-store/sha256"),
                "--active-receipt", str(receipt_path),
                "--verify-digests",
                "--staging",
                "--no-media-catalog",
            ], expect_ok=False)
            self.assertIn("lessons/1-1/lesson.json", fail_tampered.stderr)
            self.assertIn(bad_sha, fail_tampered.stderr)
            self.assertEqual(os.readlink(str(views_root / "current")), before_pointer)
            self.assertEqual(receipt_path.read_text(encoding="utf-8"), before_receipt)

            # Case 2: truncated blob
            bad_blob.write_bytes(b'{"v":')
            fail_truncated = run_json([
                sys.executable, str(ACTIVATE),
                "--store-dir", str(campus / "data"),
                "--state-dir", str(views_root),
                "--release-id", second["releaseId"],
                "--manifest", str(campus / "data/runtime/blob-releases" / second["releaseId"] / "manifest.json"),
                "--blob-root", str(campus / "data/runtime/blob-store/sha256"),
                "--active-receipt", str(receipt_path),
                "--verify-digests",
                "--staging",
                "--no-media-catalog",
            ], expect_ok=False)
            self.assertIn("lessons/1-1/lesson.json", fail_truncated.stderr)
            self.assertIn(bad_sha, fail_truncated.stderr)
            self.assertEqual(os.readlink(str(views_root / "current")), before_pointer)
            self.assertEqual(receipt_path.read_text(encoding="utf-8"), before_receipt)

            # Pre-seed size-mismatch check in publish-campus-runtime includes offending path.
            fail_publish_entry = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--publish-only",
                "--no-git-fallback",
            ], expect_ok=False)
            self.assertIn("lessons/1-1/lesson.json", fail_publish_entry.stderr)
            self.assertIn(bad_sha, fail_publish_entry.stderr)

    def test_smoke_failure_leaves_pointer_and_receipt_unchanged(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])

            time.sleep(0.02)
            (runtime / "lessons/1-1/lesson.json").write_text('{"v":2}\n', encoding="utf-8")
            second = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=False)
            views_root = campus / "data/runtime/blob-views"
            receipt_path = campus / "data/runtime/act-runtime-active-receipt.json"
            before_pointer = os.readlink(str(views_root / "current"))
            before_receipt = receipt_path.read_text(encoding="utf-8")

            failed = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--smoke", "echo 'check-alpha-failed' >&2; exit 1",
                "--no-git-fallback",
            ], expect_ok=False)
            self.assertIn("check-alpha-failed", failed.stderr)
            self.assertEqual(os.readlink(str(views_root / "current")), before_pointer)
            self.assertEqual(receipt_path.read_text(encoding="utf-8"), before_receipt)

    def test_campus_failure_leaves_oss_untouched_and_retry_resumes(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            oss_state = root / "oss-state"
            campus = root / "campus"
            write_tree(runtime, {
                "lessons/1-1/lesson.json": '{"v":1}\n',
                "cards/a.md": "alpha\n",
                "cards/b.md": "beta\n",
            })
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(ACTIVATE),
                "--store-dir", str(oss_store),
                "--state-dir", str(oss_state),
                "--release-id", first["releaseId"],
                "--sentinel", "lessons/1-1/lesson.json",
            ])
            oss_receipt_before = (oss_state / "act-runtime-active-receipt.json").read_text(encoding="utf-8")
            oss_pointer_before = os.readlink(str(oss_state / "current"))

            # Pre-seed only one blob on campus, then fail activation via smoke.
            alpha_sha = sha256_bytes(b"alpha\n")
            blob_root = campus / "data/runtime/blob-store/sha256"
            blob_root.mkdir(parents=True, exist_ok=True)
            (blob_root / alpha_sha).write_bytes(b"alpha\n")
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--smoke", "exit 1",
                "--no-git-fallback",
            ], expect_ok=False)

            self.assertEqual((oss_state / "act-runtime-active-receipt.json").read_text(encoding="utf-8"), oss_receipt_before)
            self.assertEqual(os.readlink(str(oss_state / "current")), oss_pointer_before)

            # Retry resumes with 0 missing blobs transferred because push already succeeded.
            retry = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            self.assertEqual(retry["existingBlobs"], 3)
            self.assertEqual(retry["transferredBlobs"], 0)
            self.assertTrue(retry["activated"])

    def test_structural_rebuild_then_doctor_then_incremental_push(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            snapshot = root / "snapshot"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(snapshot, {
                "lessons/1-1/lesson.json": '{"v":1}\n',
                "knowledge/cards/c1.md": "card-one\n",
            })
            first = self.publish_oss_fixture(snapshot, index, oss_store, bootstrap=True)
            manifest_path = oss_store / "runtime/blob-releases" / first["releaseId"] / "manifest.json"
            blob_root = campus / "data/runtime/blob-store/sha256"
            releases_dir = campus / "data/runtime/blob-releases"

            rebuilt = run_json([
                sys.executable, str(REBUILD),
                "--source-dir", str(snapshot),
                "--manifest", str(manifest_path),
                "--blob-root", str(blob_root),
                "--releases-dir", str(releases_dir),
            ])
            self.assertEqual(rebuilt["ingestedBlobs"], 2)
            self.assertEqual(rebuilt["missingBlobs"], [])
            self.assertEqual(rebuilt["mismatchedFiles"], [])

            doctor = run_json([
                sys.executable, str(DOCTOR),
                "--manifest", str(releases_dir / first["releaseId"] / "manifest.json"),
                "--blob-root", str(blob_root),
                "--no-media-catalog",
                "--full",
            ])
            self.assertEqual(doctor["releaseId"], first["releaseId"])
            self.assertEqual(doctor["checked"], 2)
            self.assertEqual(doctor["hashed"], 2)
            self.assertEqual(doctor["fileCount"], 2)

            # Subsequent incremental push only transfers the newly added file.
            time.sleep(0.02)
            (snapshot / "knowledge/cards/c2.md").write_text("card-two\n", encoding="utf-8")
            second = self.publish_oss_fixture(snapshot, index, oss_store, bootstrap=False)
            pushed = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            self.assertEqual(pushed["existingBlobs"], 2)
            self.assertEqual(pushed["transferredBlobs"], 1)
            self.assertTrue(pushed["activated"])

    def test_deploy_sh_local_blob_view_contract(self):
        deploy_text = DEPLOY_SH.read_text(encoding="utf-8")
        self.assertIn("local-blob-view)", deploy_text)
        self.assertIn('local-blob-view helper 目录未 bind 挂载', deploy_text)
        self.assertIn('local-blob-view helper 挂载必须只读', deploy_text)
        self.assertIn('local-blob-view helper 挂载来源不匹配', deploy_text)
        self.assertIn('RUNTIME_DELIVERY_MODE" = "local-blob-view"', deploy_text)

        # Verify require_runtime_delivery_mount accepts ro bind from matching blob root and fails on rw or wrong source.
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            fake_bin = root / "bin"
            fake_bin.mkdir()
            blob_root = root / "blob-store" / "sha256"
            blob_root.mkdir(parents=True)
            view = root / "view"
            (view / ".act-runtime-blobs").mkdir(parents=True)
            (view / ".act-runtime-release.v2.json").write_text("{}\n", encoding="utf-8")
            (view / ".act-runtime-release-materialization.v1.json").write_text("{}\n", encoding="utf-8")
            resolved_helper = str((view / ".act-runtime-blobs").resolve())
            resolved_blob_root = str(blob_root.resolve())

            findmnt = fake_bin / "findmnt"
            findmnt.write_text(
                "#!/usr/bin/env bash\n"
                "if [[ \"$*\" == *TARGET* ]]; then\n"
                "  printf '%s\\n' \"$FAKE_FINDMNT_TARGET\"\n"
                "else\n"
                "  printf '%s\\n' \"$FAKE_FINDMNT_OPTS\"\n"
                "fi\n",
                encoding="utf-8",
            )
            findmnt.chmod(0o755)
            fake_stat = fake_bin / "stat"
            fake_stat.write_text(
                "#!/usr/bin/env bash\n"
                "target=\"${@: -1}\"\n"
                "if [[ \"$target\" == \"$FAKE_BLOB_ROOT\" ]]; then\n"
                "  printf '%s\\n' \"$FAKE_SOURCE_ID\"\n"
                "else\n"
                "  printf '%s\\n' \"$FAKE_HELPER_ID\"\n"
                "fi\n",
                encoding="utf-8",
            )
            fake_stat.chmod(0o755)

            func_src = deploy_text[deploy_text.index("require_cmd() {"):deploy_text.index("require_active_receipt_mount_dir() {")]
            script = (
                "set -euo pipefail\n"
                "MODE='--runtime-cutover-app-only'\n"
                "RUNTIME_DELIVERY_MODE='local-blob-view'\n"
                "ACT_RUNTIME_OSS_RAM_ROLE=''\n"
                "PROJECT_DIR=%s\n"
                "ACT_RUNTIME_BLOB_ROOT=%s\n"
                "RUNTIME_CONTENT_DIR=%s\n"
                "%s\n"
                "require_runtime_delivery_mount\n"
            ) % (json.dumps(str(root)), json.dumps(str(blob_root)), json.dumps(str(view)), func_src)

            ok_env = dict(os.environ)
            ok_env["PATH"] = str(fake_bin) + ":" + ok_env["PATH"]
            ok_env["FAKE_FINDMNT_TARGET"] = resolved_helper
            ok_env["FAKE_FINDMNT_OPTS"] = "ro,relatime"
            ok_env["FAKE_BLOB_ROOT"] = resolved_blob_root
            ok_env["FAKE_SOURCE_ID"] = "10:100"
            ok_env["FAKE_HELPER_ID"] = "10:100"
            ok = subprocess.run(["bash", "-c", script], env=ok_env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True)
            self.assertEqual(ok.returncode, 0, ok.stderr)

            rw_env = dict(ok_env)
            rw_env["FAKE_FINDMNT_OPTS"] = "rw,relatime"
            rw = subprocess.run(["bash", "-c", script], env=rw_env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True)
            self.assertNotEqual(rw.returncode, 0)
            self.assertIn("只读", rw.stderr)

            mismatch_env = dict(ok_env)
            mismatch_env["FAKE_HELPER_ID"] = "10:999"
            mismatch = subprocess.run(["bash", "-c", script], env=mismatch_env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True)
            self.assertNotEqual(mismatch.returncode, 0)
            self.assertIn("来源不匹配", mismatch.stderr)

    def test_reload_failure_and_non_utf8_output_rollback_pointer_and_consumers(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            log_file = root / "reload.log"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])

            time.sleep(0.02)
            (runtime / "lessons/1-1/lesson.json").write_text('{"v":2}\n', encoding="utf-8")
            second = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=False)
            views_root = campus / "data/runtime/blob-views"
            receipt_path = campus / "data/runtime/act-runtime-active-receipt.json"
            evidence_path = campus / "data/runtime/campus-runtime-active-receipt.json"
            before_pointer = os.readlink(str(views_root / "current"))
            before_receipt = receipt_path.read_text(encoding="utf-8")
            before_evidence = evidence_path.read_text(encoding="utf-8")

            reload_cmd = (
                "cur=$(readlink %s/current); printf '%%s\\n' \"$cur\" >> %s; "
                "if [[ \"$cur\" == *%s* ]]; then printf '\\xff\\xfe-bad-utf8\\n' >&2; exit 1; fi; exit 0"
                % (views_root, log_file, second["releaseId"])
            )
            failed = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--reload-consumers", reload_cmd,
                "--no-git-fallback",
            ], expect_ok=False)
            self.assertIn("consumer reload failed", failed.stderr)
            self.assertEqual(os.readlink(str(views_root / "current")), before_pointer)
            self.assertEqual(receipt_path.read_text(encoding="utf-8"), before_receipt)
            self.assertEqual(evidence_path.read_text(encoding="utf-8"), before_evidence)
            calls = log_file.read_text(encoding="utf-8").splitlines()
            self.assertEqual(len(calls), 2)
            self.assertIn(second["releaseId"], calls[0])
            self.assertIn(first["releaseId"], calls[1])

    def test_doctor_with_state_dir_and_manifest_enforces_current_identity(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            time.sleep(0.02)
            (runtime / "lessons/1-1/lesson.json").write_text('{"v":2}\n', encoding="utf-8")
            second = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=False)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--publish-only",
                "--no-git-fallback",
            ])
            mismatch = run_json([
                sys.executable, str(DOCTOR),
                "--state-dir", str(campus / "data/runtime/blob-views"),
                "--manifest", str(campus / "data/runtime/blob-releases" / second["releaseId"] / "manifest.json"),
                "--blob-root", str(campus / "data/runtime/blob-store/sha256"),
                "--no-media-catalog",
            ], expect_ok=False)
            self.assertIn("does not match", mismatch.stderr)

    def test_rebuild_rejects_corrupt_existing_blob_and_hardlinked_existing(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            snapshot = root / "snapshot"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(snapshot, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(snapshot, index, oss_store, bootstrap=True)
            manifest_path = oss_store / "runtime/blob-releases" / first["releaseId"] / "manifest.json"
            blob_root = campus / "data/runtime/blob-store/sha256"
            releases_dir = campus / "data/runtime/blob-releases"
            blob_root.mkdir(parents=True)
            digest = sha256_bytes(b'{"v":1}\n')
            # Same-size corrupt existing blob must fail closed.
            (blob_root / digest).write_bytes(b'{"v":9}\n')
            res_corrupt = run_json([
                sys.executable, str(REBUILD),
                "--source-dir", str(snapshot),
                "--manifest", str(manifest_path),
                "--blob-root", str(blob_root),
                "--releases-dir", str(releases_dir),
            ], expect_ok=False)
            self.assertIn("digest mismatch", res_corrupt.stderr)

            # Hardlinked existing blob must fail closed by default.
            (blob_root / digest).write_bytes(b'{"v":1}\n')
            external = root / "external-link"
            os.link(str(blob_root / digest), str(external))
            res_link = run_json([
                sys.executable, str(REBUILD),
                "--source-dir", str(snapshot),
                "--manifest", str(manifest_path),
                "--blob-root", str(blob_root),
                "--releases-dir", str(releases_dir),
            ], expect_ok=False)
            self.assertIn("hardlink count", res_link.stderr)

    def test_protected_view_missing_leaf_is_not_reused_or_deleted(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            current_view = campus / "data/runtime/blob-views/views" / first["releaseId"]
            (current_view / "lessons/1-1/lesson.json").unlink()
            res = run_json([
                sys.executable, str(ACTIVATE),
                "--store-dir", str(campus / "data"),
                "--state-dir", str(campus / "data/runtime/blob-views"),
                "--release-id", first["releaseId"],
                "--manifest", str(campus / "data/runtime/blob-releases" / first["releaseId"] / "manifest.json"),
                "--blob-root", str(campus / "data/runtime/blob-store/sha256"),
                "--active-receipt", str(campus / "data/runtime/act-runtime-active-receipt.json"),
                "--verify-digests",
                "--staging",
                "--no-media-catalog",
                "--no-bind-helper",
            ], expect_ok=False)
            self.assertIn("refusing to replace protected active/previous view", res.stderr)
            self.assertTrue(current_view.is_dir())

    def test_verify_containers_strict_readyz_and_legacy_opt_in(self):
        import importlib.util
        import threading
        from http.server import BaseHTTPRequestHandler, HTTPServer

        spec = importlib.util.spec_from_file_location("publish_campus_verify_test", str(PUBLISH_CAMPUS))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            view = root / "view"
            helper = view / ".act-runtime-blobs"
            helper.mkdir(parents=True)
            wrong_blob = root / "wrong-blob"
            wrong_blob.mkdir()
            fake_bin = root / "bin"
            fake_bin.mkdir()
            podman = fake_bin / "podman"
            podman.write_text(
                "#!/usr/bin/env bash\n"
                "if [[ \"$1\" == 'inspect' ]]; then\n"
                "  printf '/app/course-content/runtime\\t%s\\tfalse\\n'\n"
                "  printf '/app/course-content/runtime/.act-runtime-blobs\\t%s\\tfalse\\n'\n"
                "  exit 0\n"
                "fi\n"
                "if [[ \"$1\" == 'exec' ]]; then\n"
                "  printf '%%s\\n' \"$FAKE_EXEC_JSON\"\n"
                "  exit 0\n"
                "fi\n"
                "exit 1\n" % (view, helper),
                encoding="utf-8",
            )
            podman.chmod(0o755)

            state = {"body": {}}

            class Handler(BaseHTTPRequestHandler):
                def do_GET(self):
                    raw = json.dumps(state["body"]).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(raw)))
                    self.end_headers()
                    self.wfile.write(raw)

                def log_message(self, _fmt, *_args):
                    pass

            server = HTTPServer(("127.0.0.1", 0), Handler)
            port = server.server_address[1]
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                base_env = dict(os.environ)
                base_env["PATH"] = str(fake_bin) + ":" + base_env["PATH"]
                rel = "runtime-" + "a" * 55
                msha = "b" * 64
                payload = {
                    "expectedView": str(view),
                    "expectedBlobRoot": str(helper),
                    "expectedReleaseId": rel,
                    "expectedManifestSha256": msha,
                    "appPort": str(port),
                    "waitSeconds": 1,
                }
                # 1. Wrong helper source inode must fail closed.
                wrong_payload = dict(payload, expectedBlobRoot=str(wrong_blob))
                r_wrong = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(wrong_payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=base_env,
                )
                self.assertNotEqual(r_wrong.returncode, 0)
                self.assertIn("helper mount source mismatch", r_wrong.stderr)

                # 2. Default mode rejects null identity.
                state["body"] = {"app": True, "db": True, "redis": True, "runtime": {"required": False, "ready": True, "identity": None}}
                r_null = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=base_env,
                )
                self.assertNotEqual(r_null.returncode, 0)
                self.assertIn("identity missing", r_null.stderr)

                # 3. Default mode rejects missing runtime object.
                state["body"] = {"app": True, "db": True, "redis": True}
                r_missing = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=base_env,
                )
                self.assertNotEqual(r_missing.returncode, 0)

                # 4. Explicit legacy opt-in passes for version < 1.2.3 with explicit identity:null and matching container exec identity.
                legacy_payload = dict(payload, allowLegacyReadyzNullIdentity=True)
                state["body"] = {"app": True, "db": True, "redis": True, "version": "1.2.1", "runtime": {"required": False, "ready": True, "identity": None}}
                match_env = dict(base_env, FAKE_EXEC_JSON=json.dumps({"mRelease": rel, "mSha": msha, "rRelease": rel, "rSha": msha}))
                r_leg_ok = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(legacy_payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=match_env,
                )
                self.assertEqual(r_leg_ok.returncode, 0, r_leg_ok.stderr)
                self.assertEqual(json.loads(r_leg_ok.stdout)["identityVerifiedVia"], "legacy-container-exec")

                # 4b. Explicit legacy opt-in MUST reject version >= 1.2.3.
                state["body"] = {"app": True, "db": True, "redis": True, "version": "1.2.3", "runtime": {"required": False, "ready": True, "identity": None}}
                r_leg_ver = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(legacy_payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=match_env,
                )
                self.assertNotEqual(r_leg_ver.returncode, 0)
                self.assertIn("disallowed for version", r_leg_ver.stderr)

                # 4c. Explicit legacy opt-in MUST reject omitted identity key.
                state["body"] = {"app": True, "db": True, "redis": True, "version": "1.2.1", "runtime": {"required": False, "ready": True}}
                r_leg_omit = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(legacy_payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=match_env,
                )
                self.assertNotEqual(r_leg_omit.returncode, 0)

                # 4d. APP_PORT is read from runtimeEnvFile when appPort is not passed.
                env_file = root / "act-obe.env"
                env_file.write_text("APP_PORT=%d\n" % port, encoding="utf-8")
                auto_port_payload = dict(payload, appPort=None, runtimeEnvFile=str(env_file), allowLegacyReadyzNullIdentity=True)
                state["body"] = {"app": True, "db": True, "redis": True, "version": "1.2.1", "runtime": {"required": False, "ready": True, "identity": None}}
                r_auto_port = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(auto_port_payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=match_env,
                )
                self.assertEqual(r_auto_port.returncode, 0, r_auto_port.stderr)

                bad_env = dict(base_env, FAKE_EXEC_JSON=json.dumps({"mRelease": rel, "mSha": "c" * 64, "rRelease": rel, "rSha": msha}))
                state["body"] = {"app": True, "db": True, "redis": True, "version": "1.2.1", "runtime": {"required": False, "ready": True, "identity": None}}
                r_leg_bad = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(legacy_payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=bad_env,
                )
                self.assertNotEqual(r_leg_bad.returncode, 0)
                self.assertIn("internal identity mismatch", r_leg_bad.stderr)

                # 5. Default mode passes when required=true, ready=true, identity matches.
                state["body"] = {
                    "app": True, "db": True, "redis": True,
                    "runtime": {"required": True, "ready": True, "identity": {"releaseId": rel, "manifestSha256": msha}},
                }
                r_ok = subprocess.run(
                    [sys.executable, "-c", mod.VERIFY_CONTAINERS_SCRIPT],
                    input=json.dumps(payload),
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True, env=base_env,
                )
                self.assertEqual(r_ok.returncode, 0, r_ok.stderr)
                self.assertEqual(json.loads(r_ok.stdout)["identityVerifiedVia"], "readyz")
            finally:
                server.shutdown()
                server.server_close()

    def test_materialize_staging_rejects_symlink_views_parent_before_reuse(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("mat_symlink_test", str(MATERIALIZE))
        mat = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mat)

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            manifest = mat.load_manifest(oss_store / "runtime/blob-releases" / first["releaseId"] / "manifest.json")

            state_dir = root / "state"
            state_dir.mkdir()
            external = root / "external-views"
            real_view = external / first["releaseId"]
            mat.materialize_view_staging(oss_store, manifest, real_view, blob_root=oss_store / "runtime/blobs/sha256", state_root=external)
            os.symlink(str(external), str(state_dir / "views"))
            with self.assertRaises(mat.MaterializeError) as ctx:
                mat.materialize_view_staging(
                    oss_store,
                    manifest,
                    state_dir / "views" / first["releaseId"],
                    blob_root=oss_store / "runtime/blobs/sha256",
                    state_root=state_dir,
                )
            self.assertIn("symlink not allowed", str(ctx.exception))

    def test_crash_orphaned_incoming_hardlink_recovers_in_rebuild_and_publish(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("pub_recover_test", str(PUBLISH_CAMPUS))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            snapshot = root / "snapshot"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(snapshot, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(snapshot, index, oss_store, bootstrap=True)
            manifest_path = oss_store / "runtime/blob-releases" / first["releaseId"] / "manifest.json"
            digest = sha256_bytes(b'{"v":1}\n')
            runtime_dir = campus / "data/runtime"
            blob_root = runtime_dir / "blob-store/sha256"
            incoming_root = runtime_dir / "blob-store/.incoming"
            releases_dir = runtime_dir / "blob-releases"
            blob_root.mkdir(parents=True)
            crashed_job = incoming_root / "job-crashed" / "sha256"
            crashed_job.mkdir(parents=True)
            (crashed_job / digest).write_bytes(b'{"v":1}\n')
            os.link(str(crashed_job / digest), str(blob_root / digest))
            self.assertEqual(os.lstat(str(blob_root / digest)).st_nlink, 2)

            # Rebuild recovers orphaned incoming hardlink and converges to st_nlink==1.
            rebuilt = run_json([
                sys.executable, str(REBUILD),
                "--source-dir", str(snapshot),
                "--manifest", str(manifest_path),
                "--blob-root", str(blob_root),
                "--releases-dir", str(releases_dir),
            ])
            self.assertEqual(rebuilt["recoveredLinks"], 1)
            self.assertEqual(os.lstat(str(blob_root / digest)).st_nlink, 1)

            # Also verify publish INSPECT_SCRIPT recovers a crashed job link when enforceSingleLink=True.
            crashed_job2 = incoming_root / "job-crashed-2" / "sha256"
            crashed_job2.mkdir(parents=True)
            os.link(str(blob_root / digest), str(crashed_job2 / digest))
            self.assertEqual(os.lstat(str(blob_root / digest)).st_nlink, 2)
            out = run_json([
                sys.executable, "-c",
                mod.INSPECT_SCRIPT,
            ], expect_ok=False) if False else None
            _ = out
            res = subprocess.run(
                [sys.executable, "-c", mod.INSPECT_SCRIPT],
                input=json.dumps({
                    "projectDir": str(campus),
                    "runtimeDir": str(runtime_dir),
                    "blobRoot": str(blob_root),
                    "releaseDir": str(releases_dir / first["releaseId"]),
                    "viewsRoot": str(runtime_dir / "blob-views"),
                    "partialDir": str(runtime_dir / "blob-store/.rsync-partial"),
                    "incomingRoot": str(incoming_root),
                    "jobStageDir": None,
                    "lockPath": str(runtime_dir / ".act-campus-store.lock"),
                    "items": [[digest, len(b'{"v":1}\n')]],
                    "manifestWireSha256": sha256_bytes(manifest_path.read_bytes()),
                    "receiptWireSha256": None,
                    "enforceSingleLink": True,
                    "requireRootOwner": False,
                }),
                stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True,
            )
            self.assertEqual(res.returncode, 0, res.stderr)
            parsed = json.loads(res.stdout)
            self.assertEqual(parsed["recoveredLinks"], 1)
            self.assertEqual(parsed["nonRegular"], [])
            self.assertEqual(os.lstat(str(blob_root / digest)).st_nlink, 1)

    def test_rollback_syncs_campus_evidence_and_corrupt_receipt_fails_closed(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            time.sleep(0.02)
            (runtime / "lessons/1-1/lesson.json").write_text('{"v":2}\n', encoding="utf-8")
            second = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=False)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            rolled = run_json([
                sys.executable, str(ACTIVATE),
                "--store-dir", str(campus / "data"),
                "--state-dir", str(campus / "data/runtime/blob-views"),
                "--active-receipt", str(campus / "data/runtime/act-runtime-active-receipt.json"),
                "--blob-root", str(campus / "data/runtime/blob-store/sha256"),
                "--no-media-catalog",
                "--no-bind-helper",
                "--rollback",
            ])
            self.assertEqual(rolled["current"], first["releaseId"])
            evidence = json.loads((campus / "data/runtime/campus-runtime-active-receipt.json").read_text(encoding="utf-8"))
            self.assertEqual(evidence["releaseId"], first["releaseId"])
            self.assertEqual(evidence["action"], "rollback")
            self.assertEqual(evidence["rolledBackFrom"], second["releaseId"])
            self.assertEqual(evidence["generation"], 3)
            self.assertFalse(evidence["smokePassed"])

            # Corrupt existing active receipt must fail closed instead of resetting generation to 1.
            (campus / "data/runtime/act-runtime-active-receipt.json").write_text("{bad-json", encoding="utf-8")
            fail = run_json([
                sys.executable, str(ACTIVATE),
                "--store-dir", str(campus / "data"),
                "--state-dir", str(campus / "data/runtime/blob-views"),
                "--active-receipt", str(campus / "data/runtime/act-runtime-active-receipt.json"),
                "--blob-root", str(campus / "data/runtime/blob-store/sha256"),
                "--no-media-catalog",
                "--no-bind-helper",
                "--rollback",
            ], expect_ok=False)
            self.assertIn("invalid JSON", fail.stderr)

    def test_first_activation_reload_failure_calls_rollback_reload_consumers(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            marker = root / "rollback-reload.called"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            res = run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--reload-consumers", "exit 1",
                "--rollback-reload-consumers", "echo restored > %s" % marker,
                "--no-git-fallback",
            ], expect_ok=False)
            self.assertIn("consumer reload failed", res.stderr)
            self.assertTrue(marker.is_file())
            self.assertFalse((campus / "data/runtime/blob-views/current").exists())
            self.assertFalse((campus / "data/runtime/act-runtime-active-receipt.json").exists())

    def test_commit_selection_failure_rolls_back_transaction(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("act_commit_fail_test", str(ACTIVATE))
        act = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(act)

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            runtime = root / "runtime"
            index = root / "index.sqlite"
            oss_store = root / "oss-store"
            campus = root / "campus"
            write_tree(runtime, {"lessons/1-1/lesson.json": '{"v":1}\n'})
            first = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=True)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", first["releaseId"],
                "--campus-dir", str(campus),
                "--no-git-fallback",
            ])
            time.sleep(0.02)
            (runtime / "lessons/1-1/lesson.json").write_text('{"v":2}\n', encoding="utf-8")
            second = self.publish_oss_fixture(runtime, index, oss_store, bootstrap=False)
            run_json([
                sys.executable, str(PUBLISH_CAMPUS),
                "--store-dir", str(oss_store),
                "--release-id", second["releaseId"],
                "--campus-dir", str(campus),
                "--publish-only",
                "--no-git-fallback",
            ])
            restored_calls = []
            orig_commit = act.commit_selection
            orig_restore = act.restore_selection

            def boom_commit(state_dir, ptrs, view):
                raise RuntimeError("injected commit_selection failure")

            def track_restore(state_dir, ptrs):
                restored_calls.append(dict(ptrs))
                return orig_restore(state_dir, ptrs)

            act.commit_selection = boom_commit
            act.restore_selection = track_restore
            try:
                args = act.build_parser().parse_args([
                    "--store-dir", str(campus / "data"),
                    "--state-dir", str(campus / "data/runtime/blob-views"),
                    "--release-id", second["releaseId"],
                    "--manifest", str(campus / "data/runtime/blob-releases" / second["releaseId"] / "manifest.json"),
                    "--blob-root", str(campus / "data/runtime/blob-store/sha256"),
                    "--active-receipt", str(campus / "data/runtime/act-runtime-active-receipt.json"),
                    "--verify-digests",
                    "--staging",
                    "--no-media-catalog",
                    "--no-bind-helper",
                    "--smoke", "true",
                ])
                with self.assertRaises(act.ActivateError) as ctx:
                    act.activate(args)
                self.assertIn("injected commit_selection failure", str(ctx.exception))
                self.assertEqual(len(restored_calls), 1)
                self.assertEqual(restored_calls[0]["current"], first["releaseId"])
            finally:
                act.commit_selection = orig_commit
                act.restore_selection = orig_restore

    def test_campus_python_scripts_stay_python36_compatible(self):
        scripts = [MATERIALIZE, ACTIVATE, DOCTOR, REBUILD, PUBLISH_CAMPUS]
        for script in scripts:
            source = script.read_text(encoding="utf-8")
            tree = ast.parse(source, filename=str(script), feature_version=(3, 6))
            self.assertNotIn("from __future__ import annotations", source, str(script))
            for node in ast.walk(tree):
                if hasattr(ast, "NamedExpr"):
                    self.assertNotIsInstance(node, ast.NamedExpr, str(script))
                if isinstance(node, ast.Call):
                    keywords = {kw.arg for kw in node.keywords if kw.arg}
                    self.assertNotIn("capture_output", keywords, str(script))
                    if isinstance(node.func, ast.Attribute) and node.func.attr in {"run", "Popen", "check_output"}:
                        self.assertNotIn("text", keywords, str(script))
        # Verify all inline Python scripts inside publish-campus-runtime.py under Python 3.6 grammar.
        import importlib.util
        spec = importlib.util.spec_from_file_location("publish_campus_check", str(PUBLISH_CAMPUS))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        for name in ("INSPECT_SCRIPT", "INSTALL_SCRIPT", "CLEANUP_STAGE_SCRIPT", "VERIFY_CONTAINERS_SCRIPT", "READ_ECS_RECEIPT_SCRIPT"):
            inline_src = getattr(mod, name)
            tree = ast.parse(inline_src, filename="publish-campus-runtime.py:%s" % name, feature_version=(3, 6))
            for node in ast.walk(tree):
                if isinstance(node, ast.Call):
                    keywords = {kw.arg for kw in node.keywords if kw.arg}
                    self.assertNotIn("capture_output", keywords, name)
                    if isinstance(node.func, ast.Attribute) and node.func.attr in {"run", "Popen", "check_output"}:
                        self.assertNotIn("text", keywords, name)
        # Also verify bash syntax of shell scripts.
        for sh in (BIND_LOCAL_SH, SMOKE_SH, RELOAD_SH, DEPLOY_SH):
            res = subprocess.run(["bash", "-n", str(sh)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True)
            self.assertEqual(res.returncode, 0, res.stderr)


if __name__ == "__main__":
    unittest.main()
