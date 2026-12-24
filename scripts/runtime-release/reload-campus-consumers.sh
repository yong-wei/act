#!/usr/bin/env bash
set -euo pipefail

DEPLOY_DIR="${ACT_RUNTIME_DEPLOY_DIR:-/home/projects/act/deploy/podman}"
VIEW_CURRENT="${ACT_RUNTIME_BLOB_VIEW_CURRENT:-/home/projects/act/data/runtime/blob-views/current}"
BLOB_ROOT="${ACT_RUNTIME_BLOB_ROOT:-/home/projects/act/data/runtime/blob-store/sha256}"
RUNTIME_ENV_FILE="${ACT_RUNTIME_ENV_FILE:-/home/projects/act/data/runtime/act-obe.env}"
MAX_WAIT_SECONDS="${ACT_RUNTIME_READYZ_WAIT_SECONDS:-45}"
ALLOW_LEGACY_NULL_IDENTITY="${ACT_RUNTIME_ALLOW_LEGACY_READYZ_IDENTITY:-0}"

if [[ -z "${ACT_RUNTIME_APP_PORT:-}" && -f "$RUNTIME_ENV_FILE" ]]; then
  env_app_port="$(grep -E '^APP_PORT=' "$RUNTIME_ENV_FILE" | tail -n 1 | cut -d= -f2- | tr -d '[:space:]"'"'" || true)"
  APP_PORT="${env_app_port:-8084}"
else
  APP_PORT="${ACT_RUNTIME_APP_PORT:-8084}"
fi
# deploy.sh intentionally unsets APP_IMAGE from act-obe.env unless explicitly passed by the caller.
if [[ -z "${APP_IMAGE:-}" && -f "$RUNTIME_ENV_FILE" ]]; then
  APP_IMAGE="$(grep -E '^APP_IMAGE=' "$RUNTIME_ENV_FILE" | tail -n 1 | cut -d= -f2- | tr -d '[:space:]"'"'" || true)"
fi
if [[ -z "${APP_IMAGE:-}" ]]; then
  echo "ERROR: APP_IMAGE is empty and missing from $RUNTIME_ENV_FILE; refusing to fall back to default legacy image" >&2
  exit 1
fi
SKIP_WOLFRAM_READY_CHECK="${SKIP_WOLFRAM_READY_CHECK:-${ACT_RUNTIME_SKIP_WOLFRAM_READY_CHECK:-1}}"

if [[ ! -d "$DEPLOY_DIR" || ! -x "$DEPLOY_DIR/deploy.sh" ]]; then
  echo "ERROR: deploy script missing or not executable: $DEPLOY_DIR/deploy.sh" >&2
  exit 1
fi
if [[ ! -L "$VIEW_CURRENT" ]]; then
  echo "ERROR: current runtime view pointer is not a symlink: $VIEW_CURRENT" >&2
  exit 1
fi
if [[ ! -d "$BLOB_ROOT" || -L "$BLOB_ROOT" ]]; then
  echo "ERROR: local blob root must be an existing real directory: $BLOB_ROOT" >&2
  exit 1
fi

expected_view="$(readlink -f "$VIEW_CURRENT")"
expected_blob_root="$(readlink -f "$BLOB_ROOT")"
if [[ ! -d "$expected_view" || ! -f "$expected_view/.act-runtime-release.v2.json" ]]; then
  echo "ERROR: resolved runtime view is invalid: $expected_view" >&2
  exit 1
fi

(
  cd "$DEPLOY_DIR"
  APP_IMAGE="$APP_IMAGE" \
  SKIP_WOLFRAM_READY_CHECK="$SKIP_WOLFRAM_READY_CHECK" \
  RUNTIME_DELIVERY_MODE=local-blob-view \
  RUNTIME_CONTENT_DIR="$VIEW_CURRENT" \
  ACT_RUNTIME_BLOB_ROOT="$BLOB_ROOT" \
  ./deploy.sh --runtime-cutover-app-only
)

python3 - "$expected_view" "$expected_blob_root" "$APP_PORT" "$MAX_WAIT_SECONDS" "$ALLOW_LEGACY_NULL_IDENTITY" <<'PY'
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

expected_view = os.path.realpath(sys.argv[1])
expected_blob_root = os.path.realpath(sys.argv[2])
app_port = sys.argv[3]
max_wait = int(sys.argv[4])
allow_legacy = (sys.argv[5] == "1")

with open(os.path.join(expected_view, ".act-runtime-release.v2.json"), "r", encoding="utf-8") as handle:
    manifest = json.load(handle)
expected_release = manifest.get("releaseId")
expected_manifest_sha = manifest.get("manifestSha256")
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
            "ERROR: container %s internal identity read failed: %s"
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
            "ERROR: container %s internal identity mismatch: expected (%s, %s), got %s"
            % (container_name, expected_release, expected_manifest_sha, data)
        )


for name in ("act-obe-app", "act-obe-worker"):
    proc = subprocess.run(
        ["podman", "inspect", name, "--format", "{{range .Mounts}}{{.Destination}}\t{{.Source}}\t{{.RW}}\n{{end}}"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
    )
    if proc.returncode != 0:
        raise SystemExit("ERROR: podman inspect failed for %s: %s" % (name, proc.stderr.decode("utf-8", errors="replace").strip()))
    mounts = {}
    for line in proc.stdout.decode("utf-8", errors="replace").splitlines():
        parts = line.split("\t")
        if len(parts) == 3:
            mounts[parts[0]] = {"source": parts[1], "rw": parts[2]}
    rt = mounts.get("/app/course-content/runtime")
    if not rt or rt["rw"] != "false" or os.path.realpath(rt["source"]) != expected_view:
        raise SystemExit("ERROR: container %s runtime mount mismatch: expected %s (ro), got %s" % (name, expected_view, rt))
    hp = mounts.get("/app/course-content/runtime/.act-runtime-blobs")
    if not hp or hp["rw"] != "false":
        raise SystemExit("ERROR: container %s helper mount missing or writable: %s" % (name, hp))
    hp_real = os.path.realpath(hp["source"])
    if hp_real != expected_helper_path:
        raise SystemExit("ERROR: container %s helper mount path mismatch: expected %s, got %s" % (name, expected_helper_path, hp_real))
    hp_stat = os.stat(hp_real)
    if (hp_stat.st_dev, hp_stat.st_ino) != expected_blob_id:
        raise SystemExit(
            "ERROR: container %s helper mount source mismatch: %s != %s"
            % (name, (hp_stat.st_dev, hp_stat.st_ino), expected_blob_id)
        )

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
                    for name in ("act-obe-app", "act-obe-worker"):
                        verify_container_internal_identity(name)
                    sys.exit(0)
                last_error = "legacy null identity disallowed for version %r" % (ver,)
            else:
                last_error = "runtime identity missing or unverified: %s" % runtime_status
    except (urllib.error.URLError, ValueError, OSError) as exc:
        last_error = str(exc)
    time.sleep(1)

raise SystemExit("ERROR: readyz check timed out after %ds (%s): %s" % (max_wait, ready_url, last_error))
PY
