#!/usr/bin/env bash
set -euo pipefail

# Bind the local read-only CAS blob store onto a materialized campus runtime view
# helper directory. No FUSE/ossfs is required on the outbound-blocked campus host.

BLOB_ROOT="${ACT_RUNTIME_BLOB_ROOT:-/home/projects/act/data/runtime/blob-store/sha256}"
VIEW="${ACT_RUNTIME_BLOB_VIEW:-${ACT_RUNTIME_CANDIDATE_VIEW:-}}"
VIEW_CURRENT="${ACT_RUNTIME_BLOB_VIEW_CURRENT:-/home/projects/act/data/runtime/blob-views/current}"

if [[ -z "$BLOB_ROOT" || ! -d "$BLOB_ROOT" || -L "$BLOB_ROOT" ]]; then
  echo "ERROR: local blob root must be an existing real directory: $BLOB_ROOT" >&2
  exit 1
fi
source_dir="$(readlink -f "$BLOB_ROOT")"
if [[ -z "$source_dir" || ! -d "$source_dir" || -L "$source_dir" ]]; then
  echo "ERROR: resolved local blob root is invalid: $BLOB_ROOT" >&2
  exit 1
fi

if [[ -n "$VIEW" ]]; then
  [[ -d "$VIEW" && ! -L "$VIEW" ]] || {
    echo "ERROR: blob-view is not a real directory: $VIEW" >&2
    exit 1
  }
  view="$(readlink -f "$VIEW")"
else
  [[ -L "$VIEW_CURRENT" ]] || {
    echo "ERROR: blob-view current is not a symlink: $VIEW_CURRENT" >&2
    exit 1
  }
  view="$(readlink -f "$VIEW_CURRENT")"
fi
[[ -n "$view" && -d "$view" && ! -L "$view" ]] || {
  echo "ERROR: blob-view does not resolve to a real directory" >&2
  exit 1
}

helper="$view/.act-runtime-blobs"
[[ -d "$helper" && ! -L "$helper" ]] || {
  echo "ERROR: blob-view helper is missing or unsafe: $helper" >&2
  exit 1
}
helper="$(readlink -f "$helper")"

source_id="$(stat -c '%d:%i' "$source_dir")"

if ! findmnt -rn -M "$helper" -o TARGET | grep -Fxq "$helper"; then
  chmod 0755 "$helper"
  mount --bind "$source_dir" "$helper"
  mount -o remount,bind,ro "$helper"
else
  current_id="$(stat -c '%d:%i' "$helper")"
  if [[ "$current_id" != "$source_id" ]]; then
    echo "ERROR: helper mount source mismatch: $helper ($current_id != $source_id)" >&2
    exit 1
  fi
  if ! findmnt -rn -M "$helper" -o OPTIONS | grep -Eq '(^|,)ro(,|$)'; then
    mount -o remount,bind,ro "$helper"
  fi
fi

findmnt -rn -M "$helper" -o TARGET | grep -Fxq "$helper" || {
  echo "ERROR: helper bind mount verification failed: $helper" >&2
  exit 1
}
findmnt -rn -M "$helper" -o OPTIONS | grep -Eq '(^|,)ro(,|$)' || {
  echo "ERROR: helper bind mount is not read-only: $helper" >&2
  exit 1
}
final_id="$(stat -c '%d:%i' "$helper")"
if [[ "$final_id" != "$source_id" ]]; then
  echo "ERROR: helper bind mount inode mismatch after bind: $helper ($final_id != $source_id)" >&2
  exit 1
fi
