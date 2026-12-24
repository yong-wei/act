#!/usr/bin/env python3
"""One-time structural rebuild from a dereferenced campus snapshot into CAS blobs.

Reads files listed in an immutable v2 manifest, verifies exact size and SHA-256,
and atomically inserts missing blobs into blob-store/sha256/<sha256> without
modifying the source snapshot or overwriting existing blobs.

Compatible with Python 3.6.8.
"""

import argparse
import fcntl
import hashlib
import importlib.util
import json
import os
import re
import sys
import tempfile
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REBUILD_BLOB_TEMP_PATTERN = re.compile(r"^\.blob-([0-9a-f]{64})\..+$")


def load_materializer():
    spec = importlib.util.spec_from_file_location("materialize_runtime", str(SCRIPT_DIR / "materialize-runtime.py"))
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


MATERIALIZE = load_materializer()


class RebuildError(RuntimeError):
    def __init__(self, message, code=2):
        super(RebuildError, self).__init__(message)
        self.code = code


def sha256_file(path):
    digest = hashlib.sha256()
    size = 0
    with path.open("rb") as handle:
        while True:
            chunk = handle.read(1024 * 1024)
            if not chunk:
                break
            digest.update(chunk)
            size += len(chunk)
    return digest.hexdigest(), size


def assert_no_symlink_components(base_dir, target_dir, label):
    base = Path(os.path.abspath(str(base_dir)))
    target = Path(os.path.abspath(str(target_dir)))
    if base.is_symlink():
        raise RebuildError("symlink not allowed in %s root: %s" % (label, base))
    try:
        relative = target.relative_to(base)
    except ValueError:
        raise RebuildError("%s escapes runtime root (%s): %s" % (label, base, target))
    current = base
    for part in relative.parts:
        current = current / part
        if current.is_symlink():
            raise RebuildError("symlink not allowed in %s path: %s" % (label, current))
    resolved_base = os.path.realpath(str(base))
    resolved_target = os.path.realpath(str(target))
    if resolved_target != resolved_base and not resolved_target.startswith(resolved_base.rstrip("/") + "/"):
        raise RebuildError("resolved %s escapes runtime root (%s): %s" % (label, resolved_base, resolved_target))


def recover_orphaned_incoming_links(incoming_dir, blob_root, releases_dir):
    recovered = 0
    if incoming_dir.is_dir() and not incoming_dir.is_symlink():
        for entry in list(incoming_dir.iterdir()):
            if entry.is_symlink():
                continue
            if entry.is_file():
                match = REBUILD_BLOB_TEMP_PATTERN.fullmatch(entry.name)
                if not match:
                    continue
                digest = match.group(1)
                st_src = os.lstat(str(entry))
                if st_src.st_nlink < 2:
                    continue
                dest = blob_root / digest
                if dest.is_symlink() or not dest.is_file():
                    continue
                st_dst = os.lstat(str(dest))
                if (st_src.st_dev, st_src.st_ino) == (st_dst.st_dev, st_dst.st_ino):
                    actual_sha, _size = sha256_file(dest)
                    if actual_sha == digest:
                        os.unlink(str(entry))
                        recovered += 1
            elif entry.is_dir():
                sha_sub = entry / "sha256"
                if sha_sub.is_dir() and not sha_sub.is_symlink():
                    for cand in list(sha_sub.iterdir()):
                        if cand.is_symlink() or not cand.is_file():
                            continue
                        if not re.fullmatch(r"[0-9a-f]{64}", cand.name):
                            continue
                        st_src = os.lstat(str(cand))
                        if st_src.st_nlink < 2:
                            continue
                        dest = blob_root / cand.name
                        if dest.is_symlink() or not dest.is_file():
                            continue
                        st_dst = os.lstat(str(dest))
                        if (st_src.st_dev, st_src.st_ino) == (st_dst.st_dev, st_dst.st_ino):
                            actual_sha, _size = sha256_file(dest)
                            if actual_sha == cand.name:
                                os.unlink(str(cand))
                                recovered += 1
    if releases_dir.is_dir() and not releases_dir.is_symlink():
        for rel_dir in list(releases_dir.iterdir()):
            if rel_dir.is_symlink() or not rel_dir.is_dir():
                continue
            target = rel_dir / "manifest.json"
            if not target.is_file() or target.is_symlink():
                continue
            st_dst = os.lstat(str(target))
            for cand in list(rel_dir.iterdir()):
                if cand.is_symlink() or not cand.is_file() or not cand.name.startswith(".manifest."):
                    continue
                st_src = os.lstat(str(cand))
                if st_src.st_nlink >= 2 and (st_src.st_dev, st_src.st_ino) == (st_dst.st_dev, st_dst.st_ino):
                    os.unlink(str(cand))
                    recovered += 1
    return recovered


def verify_existing_blob(destination, expected_sha256, expected_size, enforce_single_link):
    if destination.is_symlink() or not destination.is_file():
        raise RebuildError("existing blob path is not a regular file: %s" % destination)
    st = os.lstat(str(destination))
    if enforce_single_link and st.st_nlink != 1:
        raise RebuildError(
            "existing blob has unexpected hardlink count (%d) for %s"
            % (st.st_nlink, expected_sha256)
        )
    if st.st_size != expected_size:
        raise RebuildError(
            "existing blob size conflict for %s: expected %d, got %d"
            % (expected_sha256, expected_size, st.st_size)
        )
    actual_sha256, actual_size = sha256_file(destination)
    if actual_size != expected_size or actual_sha256 != expected_sha256:
        raise RebuildError(
            "existing blob digest mismatch for %s: expected %s (size %d), got %s (size %d)"
            % (expected_sha256, expected_sha256, expected_size, actual_sha256, actual_size)
        )


def write_immutable_blob(blob_root, incoming_dir, source_path, expected_sha256, expected_size, enforce_single_link):
    destination = blob_root / expected_sha256
    if destination.exists() or destination.is_symlink():
        verify_existing_blob(destination, expected_sha256, expected_size, enforce_single_link)
        return "existing"

    incoming_dir.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".blob-%s." % expected_sha256, dir=str(incoming_dir))
    digest = hashlib.sha256()
    size = 0
    try:
        try:
            with source_path.open("rb") as src, os.fdopen(fd, "wb") as dst:
                fd = -1
                while True:
                    chunk = src.read(1024 * 1024)
                    if not chunk:
                        break
                    digest.update(chunk)
                    dst.write(chunk)
                    size += len(chunk)
                dst.flush()
                os.fsync(dst.fileno())
        finally:
            if fd >= 0:
                os.close(fd)
        actual_sha256 = digest.hexdigest()
        if size != expected_size or actual_sha256 != expected_sha256:
            return ("mismatch", actual_sha256, size)
        os.chmod(tmp_name, 0o644)
        if os.geteuid() == 0:
            os.chown(tmp_name, 0, 0)
        try:
            os.link(tmp_name, str(destination))
            os.unlink(tmp_name)
            return "ingested"
        except FileExistsError:
            verify_existing_blob(destination, expected_sha256, expected_size, enforce_single_link)
            return "existing"
    finally:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)


def install_manifest(runtime_root, releases_dir, release_id, manifest_wire):
    target_dir = releases_dir / release_id
    assert_no_symlink_components(runtime_root, target_dir, "release-dir")
    target_dir.mkdir(parents=True, exist_ok=True)
    os.chmod(str(target_dir), 0o755)
    target = target_dir / "manifest.json"
    if target.exists() or target.is_symlink():
        if target.is_symlink() or not target.is_file():
            raise RebuildError("existing release manifest is not a regular file: %s" % target)
        existing = target.read_bytes()
        if existing != manifest_wire:
            raise RebuildError("existing release manifest differs from supplied manifest: %s" % target)
        return "existing"
    fd, tmp_name = tempfile.mkstemp(prefix=".manifest.", dir=str(target_dir))
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(manifest_wire)
            handle.flush()
            os.fsync(handle.fileno())
        os.chmod(tmp_name, 0o644)
        if os.geteuid() == 0:
            os.chown(tmp_name, 0, 0)
        try:
            os.link(tmp_name, str(target))
            os.unlink(tmp_name)
            return "installed"
        except FileExistsError:
            if target.is_symlink() or not target.is_file():
                raise RebuildError("existing release manifest is not a regular file: %s" % target)
            if target.read_bytes() != manifest_wire:
                raise RebuildError("existing release manifest differs from supplied manifest: %s" % target)
            return "existing"
    finally:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)


def rebuild(args):
    source_dir = Path(args.source_dir)
    if not source_dir.is_dir() or source_dir.is_symlink():
        raise RebuildError("source-dir must be an existing real directory: %s" % source_dir)
    manifest_path = Path(args.manifest)
    manifest, manifest_wire = MATERIALIZE.parse_manifest(manifest_path)

    blob_root = Path(args.blob_root)
    releases_dir = Path(args.releases_dir)
    runtime_root = blob_root.parent.parent
    assert_no_symlink_components(runtime_root, blob_root, "blob-root")
    assert_no_symlink_components(runtime_root, releases_dir, "releases-dir")
    incoming_dir = blob_root.parent / ".incoming"
    assert_no_symlink_components(runtime_root, incoming_dir, "incoming-dir")

    blob_root.parent.mkdir(parents=True, exist_ok=True)
    lock_path = runtime_root / ".act-campus-store.lock"
    assert_no_symlink_components(runtime_root, lock_path, "store-lock")
    lock_handle = open(str(lock_path), "a+")
    try:
        fcntl.flock(lock_handle.fileno(), fcntl.LOCK_EX)
        blob_root.mkdir(parents=True, exist_ok=True)
        os.chmod(str(blob_root), 0o755)
        incoming_dir.mkdir(parents=True, exist_ok=True)
        os.chmod(str(incoming_dir), 0o755)
        releases_dir.mkdir(parents=True, exist_ok=True)
        os.chmod(str(releases_dir), 0o755)
        recovered_links = recover_orphaned_incoming_links(incoming_dir, blob_root, releases_dir)

        seen_digests = {}
        ingested = 0
        existing = 0
        missing_blobs = []
        mismatched_files = []
        enforce_single_link = not args.allow_hardlinked_existing

        for item in manifest["files"]:
            rel = item["path"]
            expected_sha256 = item["sha256"]
            expected_size = item["sizeBytes"]
            if expected_sha256 in seen_digests:
                if seen_digests[expected_sha256] != expected_size:
                    raise RebuildError("manifest size conflict for digest %s" % expected_sha256)
                continue

            destination = blob_root / expected_sha256
            if destination.exists() or destination.is_symlink():
                verify_existing_blob(destination, expected_sha256, expected_size, enforce_single_link)
                existing += 1
                seen_digests[expected_sha256] = expected_size
                continue

            source_path = source_dir / rel
            if not source_path.is_file():
                entry = {"path": rel, "sha256": expected_sha256, "sizeBytes": expected_size}
                if not args.allow_missing:
                    raise RebuildError("missing source file for %s (%s)" % (rel, expected_sha256))
                missing_blobs.append(entry)
                continue

            status = write_immutable_blob(blob_root, incoming_dir, source_path, expected_sha256, expected_size, enforce_single_link)
            if status == "ingested":
                ingested += 1
                seen_digests[expected_sha256] = expected_size
            elif status == "existing":
                existing += 1
                seen_digests[expected_sha256] = expected_size
            else:
                _tag, actual_sha256, actual_size = status
                entry = {
                    "path": rel,
                    "expectedSha256": expected_sha256,
                    "expectedSizeBytes": expected_size,
                    "actualSha256": actual_sha256,
                    "actualSizeBytes": actual_size,
                }
                if not args.allow_missing:
                    raise RebuildError(
                        "source digest mismatch for %s: expected %s (size %d), got %s (size %d)"
                        % (rel, expected_sha256, expected_size, actual_sha256, actual_size)
                    )
                mismatched_files.append(entry)

        manifest_status = install_manifest(runtime_root, releases_dir, manifest["releaseId"], manifest_wire)
    finally:
        fcntl.flock(lock_handle.fileno(), fcntl.LOCK_UN)
        lock_handle.close()

    unique_total = len({item["sha256"] for item in manifest["files"]})
    return {
        "action": "rebuild-campus-blob-store",
        "releaseId": manifest["releaseId"],
        "manifestSha256": manifest["manifestSha256"],
        "treeSha256": manifest["treeSha256"],
        "fileCount": manifest["fileCount"],
        "totalBytes": manifest["totalBytes"],
        "uniqueBlobs": unique_total,
        "ingestedBlobs": ingested,
        "existingBlobs": existing,
        "recoveredLinks": recovered_links,
        "missingBlobs": missing_blobs,
        "mismatchedFiles": mismatched_files,
        "manifestStatus": manifest_status,
    }


def build_parser():
    parser = argparse.ArgumentParser(description="Rebuild a campus local CAS blob-store from a dereferenced snapshot.")
    parser.add_argument("--source-dir", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--blob-root", required=True)
    parser.add_argument("--releases-dir", required=True)
    parser.add_argument("--allow-missing", action="store_true")
    parser.add_argument("--allow-hardlinked-existing", action="store_true")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        result = rebuild(args)
    except (RebuildError, MATERIALIZE.MaterializeError) as error:
        sys.stderr.write("%s\n" % error)
        return getattr(error, "code", 2)
    sys.stdout.write(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
