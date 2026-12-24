#!/usr/bin/env bash
set -euo pipefail

root="${RUNTIME_CONTENT_DIR:-}"
if [[ -z "$root" ]]; then
  echo "ERROR: smoke check failed [env-runtime-content-dir]: RUNTIME_CONTENT_DIR is empty" >&2
  exit 1
fi
if [[ ! -d "$root" || -L "$root" ]]; then
  echo "ERROR: smoke check failed [view-directory]: missing or symlink directory $root" >&2
  exit 1
fi
for required in \
  "$root/.act-runtime-release.v2.json" \
  "$root/.act-runtime-release-materialization.v1.json"; do
  if [[ ! -f "$required" || -L "$required" ]]; then
    echo "ERROR: smoke check failed [identity-artifact]: missing or symlink file $required" >&2
    exit 1
  fi
done
if [[ ! -d "$root/.act-runtime-blobs" || -L "$root/.act-runtime-blobs" ]]; then
  echo "ERROR: smoke check failed [blob-helper-directory]: missing or symlink $root/.act-runtime-blobs" >&2
  exit 1
fi

if [[ "${ACT_RUNTIME_SMOKE_CHECK_RO_BIND:-0}" == "1" ]]; then
  helper="$(readlink -f "$root/.act-runtime-blobs")"
  if ! findmnt -rn -M "$helper" -o TARGET | grep -Fxq "$helper"; then
    echo "ERROR: smoke check failed [helper-bind-mount]: helper is not mounted at $helper" >&2
    exit 1
  fi
  if ! findmnt -rn -M "$helper" -o OPTIONS | grep -Eq '(^|,)ro(,|$)'; then
    echo "ERROR: smoke check failed [helper-bind-ro]: helper mount is not read-only at $helper" >&2
    exit 1
  fi
  if [[ -n "${ACT_RUNTIME_BLOB_ROOT:-}" ]]; then
    if [[ ! -d "$ACT_RUNTIME_BLOB_ROOT" || -L "$ACT_RUNTIME_BLOB_ROOT" ]]; then
      echo "ERROR: smoke check failed [blob-root-invalid]: $ACT_RUNTIME_BLOB_ROOT" >&2
      exit 1
    fi
    source_id="$(stat -c '%d:%i' "$(readlink -f "$ACT_RUNTIME_BLOB_ROOT")")"
    helper_id="$(stat -c '%d:%i' "$helper")"
    if [[ "$source_id" != "$helper_id" ]]; then
      echo "ERROR: smoke check failed [helper-source-mismatch]: $helper ($helper_id != $source_id)" >&2
      exit 1
    fi
  fi
fi

python3 -c '
import json
import os
import sys

root = sys.argv[1]
expected_release = os.environ.get("ACT_RUNTIME_EXPECTED_RELEASE_ID")
expected_manifest_sha = os.environ.get("ACT_RUNTIME_EXPECTED_MANIFEST_SHA256")
consumer_spec = os.environ.get("ACT_RUNTIME_CONSUMER_UID", "").strip()
sentinels = (
    "lessons/1-1/lesson.json",
    "lessons/1-1/interactive-manifest.json",
    "knowledge/authority-domain-shards/current.json",
    "knowledge/cards/authority/status.json",
    "knowledge/cards/authority/inventory.json",
    "knowledge/projection/current.json",
    "knowledge/consumer-activation/current.json",
    "knowledge/prerequisites/current.json",
    "resource-governance/micro-tutoring-resource-projection-v2.json",
)
with open(os.path.join(root, ".act-runtime-release.v2.json"), "r", encoding="utf-8") as handle:
    manifest = json.load(handle)
with open(os.path.join(root, ".act-runtime-release-materialization.v1.json"), "r", encoding="utf-8") as handle:
    receipt = json.load(handle)
release_id = manifest.get("releaseId")
manifest_sha = manifest.get("manifestSha256")
if expected_release and release_id != expected_release:
    raise SystemExit("ERROR: smoke check failed [release-id-match]: %s != %s" % (release_id, expected_release))
if expected_manifest_sha and manifest_sha != expected_manifest_sha:
    raise SystemExit("ERROR: smoke check failed [manifest-sha-match]: %s != %s" % (manifest_sha, expected_manifest_sha))
if receipt.get("releaseId") != release_id:
    raise SystemExit("ERROR: smoke check failed [receipt-release-id]: %s != %s" % (receipt.get("releaseId"), release_id))
if receipt.get("manifestSha256") != manifest_sha:
    raise SystemExit("ERROR: smoke check failed [receipt-manifest-sha]: %s != %s" % (receipt.get("manifestSha256"), manifest_sha))
bindings = {}
for item in manifest.get("files") or []:
    rel = item.get("path")
    if isinstance(rel, str):
        bindings[rel] = item
opened = [name for name in sentinels if name in bindings]
if not opened:
    if not bindings:
        raise SystemExit("ERROR: smoke check failed [sentinels-empty]: manifest has no files")
    opened = [sorted(bindings.keys())[0]]

if consumer_spec and os.geteuid() == 0:
    parts = consumer_spec.split(":")
    try:
        uid = int(parts[0])
        gid = int(parts[1]) if len(parts) > 1 else uid
        os.setgroups([])
        os.setgid(gid)
        os.setuid(uid)
    except (ValueError, OSError) as error:
        raise SystemExit("ERROR: smoke check failed [consumer-uid-drop:%s]: %s" % (consumer_spec, error))

for marker in (".act-runtime-release.v2.json", ".act-runtime-release-materialization.v1.json"):
    target = os.path.join(root, marker)
    try:
        with open(target, "rb") as handle:
            if handle.read(1) == b"":
                raise SystemExit("ERROR: smoke check failed [marker-empty:%s]" % marker)
    except OSError as error:
        raise SystemExit("ERROR: smoke check failed [marker-unreadable:%s]: %s" % (marker, error))

for relative in opened:
    target = os.path.join(root, relative)
    expected_size = bindings[relative].get("sizeBytes", 0)
    try:
        with open(target, "rb") as handle:
            head = handle.read(1)
            if head == b"" and expected_size > 0:
                raise SystemExit("ERROR: smoke check failed [sentinel-empty:%s]" % relative)
    except OSError as error:
        raise SystemExit("ERROR: smoke check failed [sentinel-unreadable:%s]: %s" % (relative, error))
' "$root"
