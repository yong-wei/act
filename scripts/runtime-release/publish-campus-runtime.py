#!/usr/bin/env python3
"""Campus-mirror incremental CAS runtime publisher and activator.

Consumes the same immutable act-runtime-release.v2 manifest produced for OSS,
pushes only missing SHA-256 blobs into a per-job staging directory via rsync
(normalizing ownership on root targets and using a sibling --partial-dir),
atomically installs blobs/manifest under a store flock using non-overwriting
hardlinks, activates with digest verification + smoke + consumer reload inside
the selection lock (writing campus evidence in the same transaction), and
verifies container mounts and readyz without touching OSS or ECS state.

Compatible with Python 3.6.8.
"""

import argparse
import datetime
import hashlib
import importlib.util
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_ROOT = REPO_ROOT / "course-content" / "runtime"
DEFAULT_CAMPUS_PROJECT_DIR = "/home/projects/act"
DEFAULT_ECS_RECEIPT_PATH = "/home/projects/act/data/runtime/act-runtime-active-receipt.json"
DEFAULT_CONSUMER_UID = "1001:65534"
CAMPUS_EVIDENCE_SCHEMA = "campus-runtime-activation-evidence.v1"
CAMPUS_EVIDENCE_FILENAME = "campus-runtime-active-receipt.json"
ACTIVE_RECEIPT_FILENAME = "act-runtime-active-receipt.json"
SHA256_PATTERN = re.compile(r"^[a-f0-9]{64}$")


def load_materializer():
    spec = importlib.util.spec_from_file_location("materialize_runtime", str(SCRIPT_DIR / "materialize-runtime.py"))
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


MATERIALIZE = load_materializer()


class CampusPublishError(RuntimeError):
    def __init__(self, message, code=2):
        super(CampusPublishError, self).__init__(message)
        self.code = code


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def collect_unique_blobs(manifest):
    unique = {}
    by_digest_paths = {}
    for item in manifest["files"]:
        digest = item["sha256"]
        size = item["sizeBytes"]
        rel = item["path"]
        if digest in unique and unique[digest] != size:
            raise CampusPublishError(
                "manifest size conflict for %s (%s): %d != %d" % (rel, digest, unique[digest], size)
            )
        unique[digest] = size
        by_digest_paths.setdefault(digest, []).append(rel)
    return unique, by_digest_paths


def copy_and_verify_stream(source_stream, destination, expected_sha256, expected_size):
    destination.parent.mkdir(parents=True, exist_ok=True)
    tmp = destination.with_name(".%s.tmp.%d" % (destination.name, os.getpid()))
    digest = hashlib.sha256()
    size = 0
    try:
        with tmp.open("wb") as out:
            while True:
                chunk = source_stream.read(1024 * 1024)
                if not chunk:
                    break
                digest.update(chunk)
                out.write(chunk)
                size += len(chunk)
            out.flush()
            os.fsync(out.fileno())
        if size != expected_size or digest.hexdigest() != expected_sha256:
            return False
        os.chmod(str(tmp), 0o644)
        os.replace(str(tmp), str(destination))
        return True
    finally:
        if tmp.exists() or tmp.is_symlink():
            tmp.unlink()


def copy_and_verify_file(source_path, destination, expected_sha256, expected_size):
    if not source_path.is_file() or source_path.is_symlink():
        return False
    try:
        if source_path.stat().st_size != expected_size:
            return False
        with source_path.open("rb") as handle:
            return copy_and_verify_stream(handle, destination, expected_sha256, expected_size)
    except OSError:
        return False


def stage_from_git(git_repo, source_revision, rel_path, destination, expected_sha256, expected_size):
    spec = "%s:course-content/runtime/%s" % (source_revision, rel_path)
    process = subprocess.Popen(
        ["git", "-C", str(git_repo), "cat-file", "blob", spec],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    ok = False
    try:
        ok = copy_and_verify_stream(process.stdout, destination, expected_sha256, expected_size)
    finally:
        if process.stdout is not None:
            process.stdout.close()
        if process.stderr is not None:
            process.stderr.read()
            process.stderr.close()
        rc = process.wait()
    if rc != 0:
        if destination.exists() or destination.is_symlink():
            destination.unlink()
        return False
    if not ok:
        raise CampusPublishError(
            "git blob mismatch for %s at %s (expected %s, size %d)"
            % (rel_path, source_revision, expected_sha256, expected_size)
        )
    return True


def stage_missing_blobs(missing_items, stage_sha_dir, by_digest_paths, blob_cache_dirs, runtime_root, git_repo, source_revision):
    stage_sha_dir.mkdir(parents=True, exist_ok=True)
    os.chmod(str(stage_sha_dir), 0o755)
    staged_bytes = 0
    staged_sources = {}
    for digest, size in missing_items:
        destination = stage_sha_dir / digest
        found = None
        for cache_dir in blob_cache_dirs:
            candidate = cache_dir / digest
            if copy_and_verify_file(candidate, destination, digest, size):
                found = "blob-cache"
                break
        if found is None and runtime_root is not None:
            for rel in by_digest_paths.get(digest, []):
                candidate = runtime_root / rel
                if copy_and_verify_file(candidate, destination, digest, size):
                    found = "runtime-root"
                    break
        if found is None and git_repo is not None:
            for rel in by_digest_paths.get(digest, []):
                if stage_from_git(git_repo, source_revision, rel, destination, digest, size):
                    found = "git-tree"
                    break
        if found is None:
            paths = by_digest_paths.get(digest, [])
            hint = paths[0] if paths else "<unknown>"
            raise CampusPublishError(
                "missing blob cannot be filled from any verified source: %s (%s, size %d)"
                % (hint, digest, size)
            )
        staged_bytes += size
        staged_sources[found] = staged_sources.get(found, 0) + 1
    return staged_bytes, staged_sources


def run_cmd(cmd, *, input_text=None, env=None, error_prefix="command failed"):
    process = subprocess.run(
        cmd,
        input=None if input_text is None else input_text.encode("utf-8"),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        env=env,
        check=False,
    )
    out_text = (process.stdout or b"").decode("utf-8", errors="replace")
    err_text = (process.stderr or b"").decode("utf-8", errors="replace")
    if process.returncode != 0:
        detail = (err_text or out_text or "").strip()
        raise CampusPublishError("%s: %s" % (error_prefix, detail or ("exit %d" % process.returncode)))
    return out_text


def run_ssh_python(host, script, payload, error_prefix):
    remote_cmd = "python3 -c %s" % shlex.quote(script)
    cmd = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", host, remote_cmd]
    out = run_cmd(cmd, input_text=json.dumps(payload), error_prefix=error_prefix)
    try:
        return json.loads(out)
    except ValueError:
        raise CampusPublishError("%s: invalid JSON response: %s" % (error_prefix, out.strip()[:400]))


def run_local_python(script, payload, error_prefix):
    out = run_cmd([sys.executable, "-c", script], input_text=json.dumps(payload), error_prefix=error_prefix)
    try:
        return json.loads(out)
    except ValueError:
        raise CampusPublishError("%s: invalid JSON response: %s" % (error_prefix, out.strip()[:400]))


SAFE_DIRS_HELPER = r"""
def assert_no_symlink_components(base_dir, target_dir):
    base = os.path.abspath(base_dir)
    target = os.path.abspath(target_dir)
    if target != base and not target.startswith(base.rstrip("/") + "/"):
        raise SystemExit("path escapes allowed root (%s): %s" % (base, target))
    if os.path.islink(base):
        raise SystemExit("symlink not allowed in root path: %s" % base)
    rel = os.path.relpath(target, base)
    current = base
    if rel != ".":
        for part in rel.split(os.sep):
            current = os.path.join(current, part)
            if os.path.islink(current):
                raise SystemExit("symlink not allowed in path: %s" % current)
    real_base = os.path.realpath(base)
    real_target = os.path.realpath(target)
    if real_target != real_base and not real_target.startswith(real_base.rstrip("/") + "/"):
        raise SystemExit("resolved path escapes allowed root (%s): %s" % (real_base, real_target))


def ensure_safe_dir(base_dir, target_dir):
    assert_no_symlink_components(base_dir, target_dir)
    if not os.path.exists(target_dir):
        os.makedirs(target_dir)
    if os.path.islink(target_dir) or not os.path.isdir(target_dir):
        raise SystemExit("expected real directory: %s" % target_dir)
    assert_no_symlink_components(base_dir, target_dir)
    os.chmod(target_dir, 0o755)


def assert_existing_blob_safe(target, digest, expected_size, enforce_single_link, require_root_owner):
    st = os.lstat(target)
    if os.path.islink(target) or not os.path.isfile(target):
        return {"reason": "not-regular-file"}
    if enforce_single_link and st.st_nlink != 1:
        return {"reason": "hardlink-count", "nlink": st.st_nlink}
    if require_root_owner and st.st_uid != 0:
        return {"reason": "non-root-owner", "uid": st.st_uid}
    if st.st_size != expected_size:
        return {"reason": "size-mismatch", "expectedSize": expected_size, "actualSize": st.st_size}
    return None


def _hash_regular_file(path):
    h = hashlib.sha256()
    total = 0
    with open(path, "rb") as handle:
        while True:
            chunk = handle.read(1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
            total += len(chunk)
    return h.hexdigest(), total


def recover_orphaned_incoming_links(incoming_root, blob_root, releases_root=None):
    import re as _re
    recovered = 0
    blob_temp_pat = _re.compile(r"^\.blob-([0-9a-f]{64})\..+$")
    sha_pat = _re.compile(r"^[0-9a-f]{64}$")
    if os.path.isdir(incoming_root) and not os.path.islink(incoming_root):
        for entry_name in os.listdir(incoming_root):
            entry = os.path.join(incoming_root, entry_name)
            if os.path.islink(entry):
                continue
            if os.path.isfile(entry):
                m = blob_temp_pat.fullmatch(entry_name)
                if not m:
                    continue
                digest = m.group(1)
                st_src = os.lstat(entry)
                if st_src.st_nlink < 2:
                    continue
                dest = os.path.join(blob_root, digest)
                if os.path.islink(dest) or not os.path.isfile(dest):
                    continue
                st_dst = os.lstat(dest)
                if (st_src.st_dev, st_src.st_ino) == (st_dst.st_dev, st_dst.st_ino):
                    actual_sha, _sz = _hash_regular_file(dest)
                    if actual_sha == digest:
                        os.unlink(entry)
                        recovered += 1
            elif os.path.isdir(entry):
                sha_sub = os.path.join(entry, "sha256")
                if os.path.isdir(sha_sub) and not os.path.islink(sha_sub):
                    for cand_name in os.listdir(sha_sub):
                        if not sha_pat.fullmatch(cand_name):
                            continue
                        cand = os.path.join(sha_sub, cand_name)
                        if os.path.islink(cand) or not os.path.isfile(cand):
                            continue
                        st_src = os.lstat(cand)
                        if st_src.st_nlink < 2:
                            continue
                        dest = os.path.join(blob_root, cand_name)
                        if os.path.islink(dest) or not os.path.isfile(dest):
                            continue
                        st_dst = os.lstat(dest)
                        if (st_src.st_dev, st_src.st_ino) == (st_dst.st_dev, st_dst.st_ino):
                            actual_sha, _sz = _hash_regular_file(dest)
                            if actual_sha == cand_name:
                                os.unlink(cand)
                                recovered += 1
                if releases_root:
                    rel_sub = os.path.join(entry, "release")
                    if os.path.isdir(rel_sub) and not os.path.islink(rel_sub):
                        for rel_id in os.listdir(releases_root) if (os.path.isdir(releases_root) and not os.path.islink(releases_root)) else []:
                            rdir = os.path.join(releases_root, rel_id)
                            if os.path.islink(rdir) or not os.path.isdir(rdir):
                                continue
                            for fname in ("manifest.json", "receipt.json"):
                                cand = os.path.join(rel_sub, fname)
                                dest = os.path.join(rdir, fname)
                                if os.path.islink(cand) or not os.path.isfile(cand) or os.path.islink(dest) or not os.path.isfile(dest):
                                    continue
                                st_src = os.lstat(cand)
                                st_dst = os.lstat(dest)
                                if st_src.st_nlink >= 2 and (st_src.st_dev, st_src.st_ino) == (st_dst.st_dev, st_dst.st_ino):
                                    os.unlink(cand)
                                    recovered += 1
    if releases_root and os.path.isdir(releases_root) and not os.path.islink(releases_root):
        for rel_id in os.listdir(releases_root):
            rdir = os.path.join(releases_root, rel_id)
            if os.path.islink(rdir) or not os.path.isdir(rdir):
                continue
            target = os.path.join(rdir, "manifest.json")
            if os.path.islink(target) or not os.path.isfile(target):
                continue
            st_dst = os.lstat(target)
            for cand_name in os.listdir(rdir):
                if not cand_name.startswith(".manifest."):
                    continue
                cand = os.path.join(rdir, cand_name)
                if os.path.islink(cand) or not os.path.isfile(cand):
                    continue
                st_src = os.lstat(cand)
                if st_src.st_nlink >= 2 and (st_src.st_dev, st_src.st_ino) == (st_dst.st_dev, st_dst.st_ino):
                    os.unlink(cand)
                    recovered += 1
    return recovered
"""


INSPECT_SCRIPT = r"""
import fcntl
import hashlib
import json
import os
import sys
""" + SAFE_DIRS_HELPER + r"""

payload = json.load(sys.stdin)
project_dir = payload["projectDir"]
runtime_dir = payload["runtimeDir"]
blob_root = payload["blobRoot"]
release_dir = payload["releaseDir"]
views_root = payload["viewsRoot"]
partial_dir = payload["partialDir"]
incoming_root = payload["incomingRoot"]
job_stage_dir = payload.get("jobStageDir")
lock_path = payload["lockPath"]
items = payload["items"]
expected_manifest_wire_sha = payload["manifestWireSha256"]
expected_receipt_wire_sha = payload.get("receiptWireSha256")
enforce_single_link = bool(payload.get("enforceSingleLink"))
require_root_owner = bool(payload.get("requireRootOwner")) and (os.geteuid() == 0)

assert_no_symlink_components(project_dir, runtime_dir)
ensure_safe_dir(project_dir, runtime_dir)
assert_no_symlink_components(runtime_dir, lock_path)
lock_fd = open(lock_path, "a+")
try:
    fcntl.flock(lock_fd.fileno(), fcntl.LOCK_EX)
    for directory in (os.path.dirname(blob_root), blob_root, partial_dir, incoming_root, os.path.dirname(release_dir), release_dir, views_root):
        ensure_safe_dir(runtime_dir, directory)
    recovered_links = recover_orphaned_incoming_links(incoming_root, blob_root, os.path.dirname(release_dir))
    if job_stage_dir:
        ensure_safe_dir(incoming_root, job_stage_dir)
        ensure_safe_dir(incoming_root, os.path.join(job_stage_dir, "sha256"))
        ensure_safe_dir(incoming_root, os.path.join(job_stage_dir, "release"))

    missing = []
    existing_count = 0
    size_mismatches = []
    non_regular = []

    for entry in items:
        digest = entry[0]
        expected_size = entry[1]
        target = os.path.join(blob_root, digest)
        if not os.path.lexists(target):
            missing.append([digest, expected_size])
            continue
        problem = assert_existing_blob_safe(target, digest, expected_size, enforce_single_link, require_root_owner)
        if problem is None:
            existing_count += 1
        elif problem["reason"] == "size-mismatch":
            problem["sha256"] = digest
            size_mismatches.append(problem)
        else:
            problem["sha256"] = digest
            non_regular.append(problem)

    manifest_path = os.path.join(release_dir, "manifest.json")
    manifest_exists = False
    manifest_matches = False
    manifest_wire_sha = None
    if os.path.islink(manifest_path):
        non_regular.append({"path": manifest_path, "reason": "symlink"})
    elif os.path.isfile(manifest_path):
        manifest_exists = True
        h = hashlib.sha256()
        with open(manifest_path, "rb") as handle:
            while True:
                chunk = handle.read(1024 * 1024)
                if not chunk:
                    break
                h.update(chunk)
        manifest_wire_sha = h.hexdigest()
        manifest_matches = (manifest_wire_sha == expected_manifest_wire_sha)

    receipt_path = os.path.join(release_dir, "receipt.json")
    receipt_exists = False
    receipt_matches = False
    if expected_receipt_wire_sha:
        if os.path.islink(receipt_path):
            non_regular.append({"path": receipt_path, "reason": "symlink"})
        elif os.path.isfile(receipt_path):
            receipt_exists = True
            h = hashlib.sha256()
            with open(receipt_path, "rb") as handle:
                while True:
                    chunk = handle.read(1024 * 1024)
                    if not chunk:
                        break
                    h.update(chunk)
            receipt_matches = (h.hexdigest() == expected_receipt_wire_sha)
finally:
    fcntl.flock(lock_fd.fileno(), fcntl.LOCK_UN)
    lock_fd.close()

sys.stdout.write(json.dumps({
    "missing": missing,
    "existingCount": existing_count,
    "sizeMismatches": size_mismatches,
    "nonRegular": non_regular,
    "manifestExists": manifest_exists,
    "manifestMatches": manifest_matches,
    "manifestWireSha256": manifest_wire_sha,
    "receiptExists": receipt_exists,
    "receiptMatches": receipt_matches,
    "recoveredLinks": recovered_links,
}))
"""


INSTALL_SCRIPT = r"""
import fcntl
import hashlib
import json
import os
import shutil
import sys
""" + SAFE_DIRS_HELPER + r"""

def hash_file(path):
    h = hashlib.sha256()
    total = 0
    with open(path, "rb") as handle:
        while True:
            chunk = handle.read(1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
            total += len(chunk)
    return h.hexdigest(), total


payload = json.load(sys.stdin)
project_dir = payload["projectDir"]
runtime_dir = payload["runtimeDir"]
blob_root = payload["blobRoot"]
release_dir = payload["releaseDir"]
incoming_root = payload["incomingRoot"]
job_stage_dir = payload["jobStageDir"]
lock_path = payload["lockPath"]
staged_blobs = payload["stagedBlobs"]
install_manifest = bool(payload.get("installManifest"))
install_receipt = bool(payload.get("installReceipt"))
expected_manifest_wire_sha = payload["manifestWireSha256"]
expected_receipt_wire_sha = payload.get("receiptWireSha256")
enforce_single_link = bool(payload.get("enforceSingleLink"))
is_root = (os.geteuid() == 0)
require_root_owner = bool(payload.get("requireRootOwner")) and is_root

assert_no_symlink_components(project_dir, runtime_dir)
assert_no_symlink_components(runtime_dir, lock_path)
lock_fd = open(lock_path, "a+")
installed_blobs = 0
dedup_hits = 0
try:
    fcntl.flock(lock_fd.fileno(), fcntl.LOCK_EX)
    for directory in (os.path.dirname(blob_root), blob_root, incoming_root, os.path.dirname(release_dir), release_dir):
        ensure_safe_dir(runtime_dir, directory)
    recover_orphaned_incoming_links(incoming_root, blob_root, os.path.dirname(release_dir))
    assert_no_symlink_components(incoming_root, job_stage_dir)

    stage_sha_dir = os.path.join(job_stage_dir, "sha256")
    for digest, expected_size in staged_blobs:
        src = os.path.join(stage_sha_dir, digest)
        dest = os.path.join(blob_root, digest)
        if os.path.islink(src) or not os.path.isfile(src):
            raise SystemExit("staged blob missing or unsafe: %s" % digest)
        actual_sha, actual_size = hash_file(src)
        if actual_size != expected_size or actual_sha != digest:
            raise SystemExit(
                "staged blob digest mismatch for %s: expected %s (size %d), got %s (size %d)"
                % (digest, digest, expected_size, actual_sha, actual_size)
            )
        os.chmod(src, 0o644)
        if is_root:
            os.chown(src, 0, 0)
        try:
            os.link(src, dest)
            os.unlink(src)
            installed_blobs += 1
        except FileExistsError:
            problem = assert_existing_blob_safe(dest, digest, expected_size, enforce_single_link, require_root_owner)
            if problem is not None:
                raise SystemExit("existing blob conflict for %s: %s" % (digest, json.dumps(problem)))
            existing_sha, existing_size = hash_file(dest)
            if existing_size != expected_size or existing_sha != digest:
                raise SystemExit(
                    "existing blob digest mismatch for %s: expected %s (size %d), got %s (size %d)"
                    % (digest, digest, expected_size, existing_sha, existing_size)
                )
            os.unlink(src)
            dedup_hits += 1

    stage_rel_dir = os.path.join(job_stage_dir, "release")
    for should_install, filename, expected_wire_sha in (
        (install_manifest, "manifest.json", expected_manifest_wire_sha),
        (install_receipt, "receipt.json", expected_receipt_wire_sha),
    ):
        if not should_install:
            continue
        src = os.path.join(stage_rel_dir, filename)
        dest = os.path.join(release_dir, filename)
        if os.path.islink(src) or not os.path.isfile(src):
            raise SystemExit("staged release artifact missing or unsafe: %s" % filename)
        actual_sha, _size = hash_file(src)
        if actual_sha != expected_wire_sha:
            raise SystemExit("staged %s wire sha mismatch: %s != %s" % (filename, actual_sha, expected_wire_sha))
        os.chmod(src, 0o644)
        if is_root:
            os.chown(src, 0, 0)
        try:
            os.link(src, dest)
            os.unlink(src)
        except FileExistsError:
            if os.path.islink(dest) or not os.path.isfile(dest):
                raise SystemExit("existing %s is not a regular file" % filename)
            existing_sha, _esize = hash_file(dest)
            if existing_sha != expected_wire_sha:
                raise SystemExit("existing %s differs from incoming: %s != %s" % (filename, existing_sha, expected_wire_sha))
            os.unlink(src)
finally:
    if os.path.isdir(job_stage_dir) and not os.path.islink(job_stage_dir):
        shutil.rmtree(job_stage_dir)
    fcntl.flock(lock_fd.fileno(), fcntl.LOCK_UN)
    lock_fd.close()

sys.stdout.write(json.dumps({"installedBlobs": installed_blobs, "dedupHits": dedup_hits}))
"""


CLEANUP_STAGE_SCRIPT = r"""
import json
import os
import shutil
import sys
""" + SAFE_DIRS_HELPER + r"""

payload = json.load(sys.stdin)
incoming_root = payload["incomingRoot"]
job_stage_dir = payload["jobStageDir"]
if os.path.lexists(job_stage_dir):
    assert_no_symlink_components(incoming_root, job_stage_dir)
    if os.path.isdir(job_stage_dir) and not os.path.islink(job_stage_dir):
        shutil.rmtree(job_stage_dir)
sys.stdout.write(json.dumps({"cleaned": True}))
"""


VERIFY_CONTAINERS_SCRIPT = r"""
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

payload = json.load(sys.stdin)
expected_view = os.path.realpath(payload["expectedView"])
expected_blob_root = os.path.realpath(payload["expectedBlobRoot"])
expected_release = payload.get("expectedReleaseId")
expected_manifest_sha = payload.get("expectedManifestSha256")
allow_legacy = bool(payload.get("allowLegacyReadyzNullIdentity"))
app_port = payload.get("appPort")
if not app_port:
    env_file = payload.get("runtimeEnvFile")
    if env_file and os.path.isfile(env_file):
        with open(env_file, "r", encoding="utf-8", errors="replace") as handle:
            for line in handle:
                if line.startswith("APP_PORT="):
                    val = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if val:
                        app_port = val
app_port = app_port or "8084"
max_wait = int(payload.get("waitSeconds") or 45)
containers = payload.get("containers") or ["act-obe-app", "act-obe-worker"]
expected_helper_path = os.path.realpath(os.path.join(expected_view, ".act-runtime-blobs"))
blob_stat = os.stat(expected_blob_root)
expected_blob_id = (blob_stat.st_dev, blob_stat.st_ino)


def verify_container_internal_identity(container_name):
    probe = (
        "const fs=require('fs');"
        "const m=JSON.parse(fs.readFileSync('/app/course-content/runtime/.act-runtime-release.v2.json','utf8'));"
        "const r=JSON.parse(fs.readFileSync('/app/act-runtime-state/act-runtime-active-receipt.json','utf8'));"
        "const s=r.selection||{};"
        "console.log(JSON.stringify({mRelease:m.releaseId,mSha:m.manifestSha256,rRelease:s.releaseId,rSha:s.manifestSha256}));"
    )
    proc = subprocess.run(
        ["podman", "exec", container_name, "node", "-e", probe],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
    )
    if proc.returncode != 0:
        raise SystemExit(
            "container %s internal identity read failed: %s"
            % (container_name, proc.stderr.decode("utf-8", errors="replace").strip())
        )
    data = json.loads(proc.stdout.decode("utf-8"))
    if (
        data.get("mRelease") != expected_release
        or data.get("mSha") != expected_manifest_sha
        or data.get("rRelease") != expected_release
        or data.get("rSha") != expected_manifest_sha
    ):
        raise SystemExit(
            "container %s internal identity mismatch: expected (%s, %s), got %s"
            % (container_name, expected_release, expected_manifest_sha, data)
        )


verified = {}
for name in containers:
    proc = subprocess.run(
        ["podman", "inspect", name, "--format", "{{range .Mounts}}{{.Destination}}\t{{.Source}}\t{{.RW}}\n{{end}}"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
    )
    if proc.returncode != 0:
        raise SystemExit("podman inspect failed for %s: %s" % (name, proc.stderr.decode("utf-8", errors="replace").strip()))
    mounts = {}
    for line in proc.stdout.decode("utf-8", errors="replace").splitlines():
        parts = line.split("\t")
        if len(parts) == 3:
            mounts[parts[0]] = {"source": parts[1], "rw": parts[2]}
    rt = mounts.get("/app/course-content/runtime")
    if not rt or rt["rw"] != "false" or os.path.realpath(rt["source"]) != expected_view:
        raise SystemExit("container %s runtime mount mismatch: expected %s (ro), got %s" % (name, expected_view, rt))
    hp = mounts.get("/app/course-content/runtime/.act-runtime-blobs")
    if not hp or hp["rw"] != "false":
        raise SystemExit("container %s helper mount missing or writable: %s" % (name, hp))
    hp_real = os.path.realpath(hp["source"])
    if hp_real != expected_helper_path:
        raise SystemExit("container %s helper mount path mismatch: expected %s, got %s" % (name, expected_helper_path, hp_real))
    hp_stat = os.stat(hp_real)
    if (hp_stat.st_dev, hp_stat.st_ino) != expected_blob_id:
        raise SystemExit(
            "container %s helper mount source mismatch: %s != %s"
            % (name, (hp_stat.st_dev, hp_stat.st_ino), expected_blob_id)
        )
    verified[name] = {"runtimeSource": os.path.realpath(rt["source"]), "helperSource": hp_real}

ready_url = "http://127.0.0.1:%s/api/readyz" % app_port
deadline = time.time() + max_wait
last_error = "timeout"
while time.time() < deadline:
    try:
        with urllib.request.urlopen(ready_url, timeout=5) as resp:
            status = resp.getcode()
            body = json.loads(resp.read().decode("utf-8"))
        runtime_status = body.get("runtime")
        if status != 200 or body.get("app") is not True or body.get("db") is not True or body.get("redis") is not True:
            last_error = "status=%s body=%s" % (status, body)
        elif not isinstance(runtime_status, dict):
            last_error = "missing runtime object in readyz: %s" % body
        elif runtime_status.get("ready") is not True:
            last_error = "runtime.ready is not true: %s" % runtime_status
        else:
            identity = runtime_status.get("identity")
            required = runtime_status.get("required")
            if required is True and isinstance(identity, dict):
                if (
                    identity.get("releaseId") == expected_release
                    and identity.get("manifestSha256") == expected_manifest_sha
                ):
                    sys.stdout.write(json.dumps({
                        "containers": verified,
                        "readyzStatus": status,
                        "readyzVersion": body.get("version"),
                        "identityVerifiedVia": "readyz",
                    }))
                    sys.exit(0)
                last_error = "runtime identity mismatch: %s != (%s, %s)" % (identity, expected_release, expected_manifest_sha)
            elif allow_legacy and required is False and ("identity" in runtime_status and runtime_status["identity"] is None):
                ver = body.get("version") or ""
                ver_parts = ver.split(".") if isinstance(ver, str) else []
                try:
                    parsed_ver = tuple(int(p) for p in ver_parts[:3]) if len(ver_parts) >= 3 else None
                except ValueError:
                    parsed_ver = None
                if parsed_ver is not None and parsed_ver < (1, 2, 3):
                    for name in containers:
                        verify_container_internal_identity(name)
                    sys.stdout.write(json.dumps({
                        "containers": verified,
                        "readyzStatus": status,
                        "readyzVersion": body.get("version"),
                        "identityVerifiedVia": "legacy-container-exec",
                    }))
                    sys.exit(0)
                last_error = "legacy null identity disallowed for version %r" % (ver,)
            else:
                last_error = "runtime identity missing or unverified: %s" % runtime_status
    except (urllib.error.URLError, ValueError, OSError) as exc:
        last_error = str(exc)
    time.sleep(1)

raise SystemExit("readyz check timed out after %ds (%s): %s" % (max_wait, ready_url, last_error))
"""


READ_ECS_RECEIPT_SCRIPT = r"""
import json
import os
import sys

payload = json.load(sys.stdin)
path = payload["path"]
if not os.path.isfile(path):
    sys.stdout.write(json.dumps({"available": False}))
else:
    with open(path, "r", encoding="utf-8") as handle:
        data = json.load(handle)
    sel = data.get("selection") or {}
    sys.stdout.write(json.dumps({
        "available": True,
        "releaseId": sel.get("releaseId"),
        "manifestSha256": sel.get("manifestSha256"),
        "treeSha256": sel.get("treeSha256"),
        "generation": sel.get("generation"),
    }))
"""


def format_digest_problems(problems, by_digest_paths):
    formatted = []
    for entry in problems[:5]:
        digest = entry.get("sha256")
        if digest:
            paths = by_digest_paths.get(digest, [])
            hint = paths[0] if paths else "<unknown>"
            item = dict(entry)
            item["path"] = hint
            formatted.append(item)
        else:
            formatted.append(entry)
    return json.dumps(formatted, ensure_ascii=False)


def run_target_python(target, script, payload, error_prefix):
    if target["mode"] == "remote":
        return run_ssh_python(target["host"], script, payload, error_prefix)
    return run_local_python(script, payload, error_prefix)


def rsync_push(target, src_dir, dest_dir, partial_dir, error_prefix):
    dest = "%s:%s/" % (target["host"], dest_dir) if target["mode"] == "remote" else "%s/" % dest_dir
    cmd = [
        "rsync",
        "-rlpt",
        "--no-owner",
        "--no-group",
        "--partial",
        "--partial-dir=%s" % partial_dir,
        "--chmod=D0755,F0644",
    ]
    if target["mode"] == "remote":
        if target.get("host", "").startswith("root@"):
            cmd.append("--chown=root:root")
        cmd.extend(["-e", "ssh -o BatchMode=yes -o ConnectTimeout=15"])
    cmd.extend(["%s/" % str(src_dir).rstrip("/"), dest])
    run_cmd(cmd, error_prefix=error_prefix)


def resolve_manifest_inputs(args):
    store_dir = Path(args.store_dir) if args.store_dir else None
    manifest_path = None
    receipt_path = Path(args.receipt) if args.receipt else None
    if args.manifest:
        manifest_path = Path(args.manifest)
    elif store_dir and args.release_id:
        manifest_path = MATERIALIZE.manifest_path(store_dir, args.release_id)
        if receipt_path is None:
            candidate_receipt = manifest_path.parent / "receipt.json"
            if candidate_receipt.is_file():
                receipt_path = candidate_receipt
    else:
        raise CampusPublishError("either --manifest or both --store-dir and --release-id are required")

    manifest, manifest_wire = MATERIALIZE.parse_manifest(manifest_path)
    release_id = manifest["releaseId"]
    if args.release_id and release_id != args.release_id:
        raise CampusPublishError("manifest releaseId mismatch: %s != %s" % (release_id, args.release_id))
    if args.expected_release_id and release_id != args.expected_release_id:
        raise CampusPublishError("expected releaseId mismatch: %s != %s" % (release_id, args.expected_release_id))
    if args.expected_manifest_sha256 and manifest["manifestSha256"] != args.expected_manifest_sha256:
        raise CampusPublishError(
            "expected manifestSha256 mismatch: %s != %s"
            % (manifest["manifestSha256"], args.expected_manifest_sha256)
        )
    receipt_wire = None
    if receipt_path is not None:
        MATERIALIZE.parse_receipt(receipt_path, manifest, manifest_wire)
        receipt_wire = receipt_path.read_bytes()
    return manifest, manifest_wire, receipt_wire


def resolve_reload_command(args, target):
    if args.no_reload_consumers:
        return ""
    if args.reload_consumers is not None:
        return args.reload_consumers
    if target["mode"] == "remote":
        deploy_dir = os.path.join(target["project_dir"], "deploy", "podman")
        current_view = os.path.join(target["project_dir"], "data", "runtime", "blob-views", "current")
        reload_script = os.path.join(target["project_dir"], "scripts", "runtime-release", "reload-campus-consumers.sh")
        legacy_flag = "1" if args.allow_legacy_readyz_null_identity else "0"
        env_prefix = (
            "ACT_RUNTIME_DEPLOY_DIR=%s ACT_RUNTIME_BLOB_VIEW_CURRENT=%s "
            "ACT_RUNTIME_BLOB_ROOT=%s ACT_RUNTIME_ENV_FILE=%s "
            "ACT_RUNTIME_ALLOW_LEGACY_READYZ_IDENTITY=%s"
            % (
                shlex.quote(deploy_dir),
                shlex.quote(current_view),
                shlex.quote(os.path.join(target["project_dir"], "data", "runtime", "blob-store", "sha256")),
                shlex.quote(os.path.join(target["project_dir"], "data", "runtime", "act-obe.env")),
                shlex.quote(legacy_flag),
            )
        )
        if args.app_port:
            env_prefix += " ACT_RUNTIME_APP_PORT=%s" % shlex.quote(str(args.app_port))
        return "%s bash %s" % (env_prefix, shlex.quote(reload_script))
    return ""


def activate_on_target(args, target, paths, manifest, evidence_payload, reload_cmd):
    release_id = manifest["releaseId"]
    if target["mode"] == "remote":
        scripts_dir = os.path.join(target["project_dir"], "scripts", "runtime-release")
        activate_script = os.path.join(scripts_dir, "activate-runtime.py")
        bind_helper = (
            args.bind_helper if args.bind_helper is not None
            else ("bash %s" % shlex.quote(os.path.join(scripts_dir, "bind-runtime-local-blob-view-helper.sh")))
        )
        smoke_default = (
            "ACT_RUNTIME_EXPECTED_RELEASE_ID=%s ACT_RUNTIME_EXPECTED_MANIFEST_SHA256=%s "
            "ACT_RUNTIME_BLOB_ROOT=%s ACT_RUNTIME_CONSUMER_UID=%s ACT_RUNTIME_SMOKE_CHECK_RO_BIND=1 bash %s"
            % (
                shlex.quote(release_id),
                shlex.quote(manifest["manifestSha256"]),
                shlex.quote(paths["blob_root"]),
                shlex.quote(args.consumer_uid),
                shlex.quote(os.path.join(scripts_dir, "smoke-candidate-view.sh")),
            )
        )
        smoke = args.smoke if args.smoke is not None else smoke_default
    else:
        activate_script = str(SCRIPT_DIR / "activate-runtime.py")
        bind_helper = args.bind_helper if args.bind_helper is not None else ""
        smoke_default = (
            "ACT_RUNTIME_EXPECTED_RELEASE_ID=%s ACT_RUNTIME_EXPECTED_MANIFEST_SHA256=%s bash %s"
            % (
                shlex.quote(release_id),
                shlex.quote(manifest["manifestSha256"]),
                shlex.quote(str(SCRIPT_DIR / "smoke-candidate-view.sh")),
            )
        )
        smoke = args.smoke if args.smoke is not None else smoke_default

    argv = [
        "python3" if target["mode"] == "remote" else sys.executable,
        activate_script,
        "--store-dir", paths["store_dir"],
        "--state-dir", paths["views_root"],
        "--release-id", release_id,
        "--manifest", paths["manifest_path"],
        "--blob-root", paths["blob_root"],
        "--active-receipt", paths["active_receipt_path"],
        "--campus-evidence-path", paths["evidence_path"],
        "--campus-evidence-json", json.dumps(evidence_payload, sort_keys=True),
        "--verify-digests",
        "--staging",
        "--no-media-catalog",
        "--require-smoke",
        "--smoke", smoke,
    ]
    if bind_helper:
        argv.extend(["--bind-helper", bind_helper])
    else:
        argv.append("--no-bind-helper")
    if reload_cmd:
        argv.extend(["--reload-consumers", reload_cmd])
    if args.rollback_reload_consumers:
        argv.extend(["--rollback-reload-consumers", args.rollback_reload_consumers])

    if target["mode"] == "remote":
        remote_cmd = " ".join(shlex.quote(part) for part in argv)
        out = run_cmd(
            ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", target["host"], remote_cmd],
            error_prefix="campus activation failed",
        )
    else:
        out = run_cmd(argv, error_prefix="campus activation failed")
    try:
        return json.loads(out)
    except ValueError:
        raise CampusPublishError("campus activation returned invalid JSON: %s" % out.strip()[:400])


def compare_ecs(host, receipt_path, manifest):
    try:
        ecs = run_ssh_python(host, READ_ECS_RECEIPT_SCRIPT, {"path": receipt_path}, "ecs receipt read failed")
    except CampusPublishError as error:
        return {"checked": False, "error": str(error)}
    if not ecs.get("available"):
        return {"checked": True, "available": False, "matched": False}
    matched = (
        ecs.get("releaseId") == manifest["releaseId"]
        and ecs.get("manifestSha256") == manifest["manifestSha256"]
        and ecs.get("treeSha256") == manifest["treeSha256"]
    )
    return {
        "checked": True,
        "available": True,
        "matched": matched,
        "ecsReleaseId": ecs.get("releaseId"),
        "ecsManifestSha256": ecs.get("manifestSha256"),
        "ecsGeneration": ecs.get("generation"),
    }


def publish_campus(args):
    if bool(args.campus_host) == bool(args.campus_dir):
        raise CampusPublishError("specify exactly one of --campus-host or --campus-dir")
    if args.campus_host:
        if args.campus_host.startswith("-"):
            raise CampusPublishError("invalid --campus-host")
        project_dir = args.campus_project_dir.rstrip("/")
        target = {"mode": "remote", "host": args.campus_host, "project_dir": project_dir}
    else:
        project_dir = str(Path(args.campus_dir).resolve()).rstrip("/")
        target = {"mode": "local", "project_dir": project_dir}

    manifest, manifest_wire, receipt_wire = resolve_manifest_inputs(args)
    release_id = manifest["releaseId"]
    unique_blobs, by_digest_paths = collect_unique_blobs(manifest)
    manifest_wire_sha = sha256_bytes(manifest_wire)
    receipt_wire_sha = sha256_bytes(receipt_wire) if receipt_wire is not None else None

    runtime_dir = os.path.join(project_dir, "data", "runtime")
    blob_store_dir = os.path.join(runtime_dir, "blob-store")
    blob_root = os.path.join(blob_store_dir, "sha256")
    partial_dir = os.path.join(blob_store_dir, ".rsync-partial")
    incoming_root = os.path.join(blob_store_dir, ".incoming")
    release_dir = os.path.join(runtime_dir, "blob-releases", release_id)
    views_root = os.path.join(runtime_dir, "blob-views")
    lock_path = os.path.join(runtime_dir, ".act-campus-store.lock")
    job_id = "job-%s" % uuid.uuid4().hex[:16]
    job_stage_dir = os.path.join(incoming_root, job_id)
    paths = {
        "store_dir": os.path.join(project_dir, "data"),
        "runtime_dir": runtime_dir,
        "blob_root": blob_root,
        "release_dir": release_dir,
        "manifest_path": os.path.join(release_dir, "manifest.json"),
        "views_root": views_root,
        "active_receipt_path": os.path.join(runtime_dir, ACTIVE_RECEIPT_FILENAME),
        "evidence_path": os.path.join(runtime_dir, CAMPUS_EVIDENCE_FILENAME),
    }
    enforce_single_link = (target["mode"] == "remote")
    require_root_owner = (target["mode"] == "remote")

    blob_items = sorted([[digest, size] for digest, size in unique_blobs.items()], key=lambda entry: entry[0])
    inspect_payload = {
        "projectDir": project_dir,
        "runtimeDir": runtime_dir,
        "blobRoot": blob_root,
        "releaseDir": release_dir,
        "viewsRoot": views_root,
        "partialDir": partial_dir,
        "incomingRoot": incoming_root,
        "jobStageDir": job_stage_dir,
        "lockPath": lock_path,
        "items": blob_items,
        "manifestWireSha256": manifest_wire_sha,
        "receiptWireSha256": receipt_wire_sha,
        "enforceSingleLink": enforce_single_link,
        "requireRootOwner": require_root_owner,
    }
    before = run_target_python(target, INSPECT_SCRIPT, inspect_payload, "campus pre-sync inspect failed")
    if before["nonRegular"]:
        raise CampusPublishError(
            "campus store contains unsafe entries: %s" % format_digest_problems(before["nonRegular"], by_digest_paths)
        )
    if before["sizeMismatches"]:
        raise CampusPublishError(
            "campus store has size mismatches: %s" % format_digest_problems(before["sizeMismatches"], by_digest_paths)
        )
    if before["manifestExists"] and not before["manifestMatches"]:
        raise CampusPublishError(
            "campus already has a different manifest.json for %s (%s != %s)"
            % (release_id, before["manifestWireSha256"], manifest_wire_sha)
        )
    if receipt_wire_sha and before["receiptExists"] and not before["receiptMatches"]:
        raise CampusPublishError("campus already has a different receipt.json for %s" % release_id)

    missing_items = [(entry[0], entry[1]) for entry in before["missing"]]
    existing_count = int(before["existingCount"])
    if existing_count + len(missing_items) != len(unique_blobs):
        raise CampusPublishError("campus blob inventory mismatch before staging")

    blob_cache_dirs = []
    if args.store_dir:
        blob_cache_dirs.append(Path(args.store_dir) / "runtime" / "blobs" / "sha256")
    for cache_dir in args.blob_cache_dir:
        blob_cache_dirs.append(Path(cache_dir))
    runtime_root = Path(args.root).resolve() if args.root else None
    git_repo = None if args.no_git_fallback else Path(args.git_repo).resolve()

    transferred_blobs = 0
    transferred_bytes = 0
    staged_sources = {}
    need_manifest_push = not before["manifestExists"]
    need_receipt_push = bool(receipt_wire is not None and not before["receiptExists"])

    temp_root = Path(tempfile.mkdtemp(prefix="act-campus-publish-"))
    install_called = False
    try:
        if missing_items:
            stage_sha_dir = temp_root / "sha256"
            transferred_bytes, staged_sources = stage_missing_blobs(
                missing_items,
                stage_sha_dir,
                by_digest_paths,
                blob_cache_dirs,
                runtime_root,
                git_repo,
                manifest["sourceRevision"],
            )
            rsync_push(
                target,
                stage_sha_dir,
                os.path.join(job_stage_dir, "sha256"),
                partial_dir,
                "campus blob rsync failed",
            )
            transferred_blobs = len(missing_items)

        if need_manifest_push or need_receipt_push:
            stage_rel_dir = temp_root / "release"
            stage_rel_dir.mkdir(parents=True, exist_ok=True)
            os.chmod(str(stage_rel_dir), 0o755)
            if need_manifest_push:
                manifest_stage = stage_rel_dir / "manifest.json"
                manifest_stage.write_bytes(manifest_wire)
                os.chmod(str(manifest_stage), 0o644)
            if need_receipt_push and receipt_wire is not None:
                receipt_stage = stage_rel_dir / "receipt.json"
                receipt_stage.write_bytes(receipt_wire)
                os.chmod(str(receipt_stage), 0o644)
            rsync_push(
                target,
                stage_rel_dir,
                os.path.join(job_stage_dir, "release"),
                partial_dir,
                "campus manifest rsync failed",
            )

        install_called = True
        install_result = run_target_python(
            target,
            INSTALL_SCRIPT,
            {
                "projectDir": project_dir,
                "runtimeDir": runtime_dir,
                "blobRoot": blob_root,
                "releaseDir": release_dir,
                "incomingRoot": incoming_root,
                "jobStageDir": job_stage_dir,
                "lockPath": lock_path,
                "stagedBlobs": [[digest, size] for digest, size in missing_items],
                "installManifest": need_manifest_push,
                "installReceipt": need_receipt_push,
                "manifestWireSha256": manifest_wire_sha,
                "receiptWireSha256": receipt_wire_sha,
                "enforceSingleLink": enforce_single_link,
                "requireRootOwner": require_root_owner,
            },
            "campus atomic install failed",
        )
        transferred_blobs = int(install_result.get("installedBlobs", transferred_blobs))
    finally:
        shutil.rmtree(str(temp_root), ignore_errors=True)
        if not install_called:
            try:
                run_target_python(
                    target,
                    CLEANUP_STAGE_SCRIPT,
                    {"incomingRoot": incoming_root, "jobStageDir": job_stage_dir},
                    "campus stage cleanup failed",
                )
            except CampusPublishError:
                pass

    post_payload = dict(inspect_payload)
    post_payload["jobStageDir"] = None
    after = run_target_python(target, INSPECT_SCRIPT, post_payload, "campus post-sync verify failed")
    if after["nonRegular"] or after["sizeMismatches"] or after["missing"]:
        raise CampusPublishError(
            "campus post-sync verification failed: missing=%s mismatches=%s nonRegular=%s"
            % (
                format_digest_problems([{"sha256": e[0], "expectedSize": e[1]} for e in after["missing"]], by_digest_paths),
                format_digest_problems(after["sizeMismatches"], by_digest_paths),
                format_digest_problems(after["nonRegular"], by_digest_paths),
            )
        )
    if not (after["manifestExists"] and after["manifestMatches"]):
        raise CampusPublishError("campus manifest verification failed after install")
    if receipt_wire_sha and not (after["receiptExists"] and after["receiptMatches"]):
        raise CampusPublishError("campus receipt verification failed after install")

    activation = None
    evidence = None
    container_verification = None
    reload_cmd = resolve_reload_command(args, target)
    if not args.publish_only:
        evidence_payload = {
            "schemaVersion": CAMPUS_EVIDENCE_SCHEMA,
            "target": "campus",
            "releaseId": release_id,
            "manifestSha256": manifest["manifestSha256"],
            "manifestWireSha256": manifest_wire_sha,
            "treeSha256": manifest["treeSha256"],
            "fileCount": manifest["fileCount"],
            "totalBytes": manifest["totalBytes"],
            "uniqueBlobs": len(unique_blobs),
            "existingBlobs": existing_count,
            "transferredBlobs": transferred_blobs,
            "transferredBytes": transferred_bytes,
            "verifiedDigests": True,
            "smokePassed": True,
            "consumersReloaded": bool(reload_cmd),
            "activeReceiptPath": paths["active_receipt_path"],
            "activatedAt": datetime.datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
        }
        activation = activate_on_target(args, target, paths, manifest, evidence_payload, reload_cmd)
        evidence = activation.get("campusEvidence")
        if target["mode"] == "remote" and reload_cmd and not args.skip_container_verify:
            container_verification = run_ssh_python(
                target["host"],
                VERIFY_CONTAINERS_SCRIPT,
                {
                    "expectedView": os.path.join(views_root, "views", release_id),
                    "expectedBlobRoot": blob_root,
                    "expectedReleaseId": release_id,
                    "expectedManifestSha256": manifest["manifestSha256"],
                    "allowLegacyReadyzNullIdentity": bool(args.allow_legacy_readyz_null_identity),
                    "appPort": args.app_port,
                    "runtimeEnvFile": os.path.join(runtime_dir, "act-obe.env"),
                },
                "campus container/readyz verification failed",
            )

    result = {
        "action": "publish-campus-runtime",
        "target": target["host"] if target["mode"] == "remote" else target["project_dir"],
        "releaseId": release_id,
        "manifestSha256": manifest["manifestSha256"],
        "manifestWireSha256": manifest_wire_sha,
        "treeSha256": manifest["treeSha256"],
        "fileCount": manifest["fileCount"],
        "totalBytes": manifest["totalBytes"],
        "uniqueBlobs": len(unique_blobs),
        "existingBlobs": existing_count,
        "transferredBlobs": transferred_blobs,
        "transferredBytes": transferred_bytes,
        "stagedSources": staged_sources,
        "manifestPushed": need_manifest_push,
        "activated": not args.publish_only,
        "consumersReloaded": bool(reload_cmd) and not args.publish_only,
    }
    if activation is not None:
        result["activation"] = activation
    if evidence is not None:
        result["campusEvidence"] = evidence
    if container_verification is not None:
        result["containerVerification"] = container_verification
    if args.compare_ecs_host:
        result["ecsParity"] = compare_ecs(args.compare_ecs_host, args.ecs_receipt_path, manifest)
    return result


def build_parser():
    parser = argparse.ArgumentParser(description="Incrementally push and activate a runtime v2 manifest on the campus mirror.")
    parser.add_argument("--manifest")
    parser.add_argument("--receipt")
    parser.add_argument("--store-dir")
    parser.add_argument("--release-id")
    parser.add_argument("--expected-release-id")
    parser.add_argument("--expected-manifest-sha256")
    parser.add_argument("--root", default=str(DEFAULT_ROOT))
    parser.add_argument("--blob-cache-dir", action="append", default=[])
    parser.add_argument("--git-repo", default=str(REPO_ROOT))
    parser.add_argument("--no-git-fallback", action="store_true")
    parser.add_argument("--campus-host")
    parser.add_argument("--campus-dir")
    parser.add_argument("--campus-project-dir", default=DEFAULT_CAMPUS_PROJECT_DIR)
    parser.add_argument("--bind-helper")
    parser.add_argument("--smoke")
    parser.add_argument("--consumer-uid", default=DEFAULT_CONSUMER_UID)
    parser.add_argument("--reload-consumers")
    parser.add_argument("--rollback-reload-consumers")
    parser.add_argument("--no-reload-consumers", action="store_true")
    parser.add_argument("--allow-legacy-readyz-null-identity", action="store_true")
    parser.add_argument("--skip-container-verify", action="store_true")
    parser.add_argument("--app-port")
    parser.add_argument("--publish-only", action="store_true")
    parser.add_argument("--compare-ecs-host")
    parser.add_argument("--ecs-receipt-path", default=DEFAULT_ECS_RECEIPT_PATH)
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        result = publish_campus(args)
    except (CampusPublishError, MATERIALIZE.MaterializeError) as error:
        sys.stderr.write("%s\n" % error)
        return getattr(error, "code", 2)
    sys.stdout.write(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
