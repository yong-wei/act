#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

SKIP_BUILD="${SKIP_BUILD:-0}"
DEPLOY_SCOPE="app"
EXPLICIT_SSH_TARGET="${SSH_TARGET:-}"
SSH_TARGET="${SSH_TARGET:-root@121.40.124.135}"
CAMPUS_APP=0
REMOTE_PROJECT_DIR="${REMOTE_PROJECT_DIR:-/home/projects/act}"
LOCAL_IMAGE_TAR="${LOCAL_IMAGE_TAR:-deploy/images/act-obe.tar}"
LOCAL_PROVENANCE_FILE="${LOCAL_PROVENANCE_FILE:-${LOCAL_IMAGE_TAR}.provenance.json}"
REMOTE_IMAGES_DIR="${REMOTE_IMAGES_DIR:-${REMOTE_PROJECT_DIR}/images}"
REMOTE_IMAGE_TAR="${REMOTE_IMAGE_TAR:-${REMOTE_IMAGES_DIR}/act-obe.tar}"
REMOTE_PROVENANCE_FILE="${REMOTE_PROVENANCE_FILE:-${REMOTE_IMAGE_TAR}.provenance.json}"
LOCAL_RUNTIME_DIR="${LOCAL_RUNTIME_DIR:-${ROOT_DIR}/course-content/runtime}"
REMOTE_RUNTIME_DIR="${REMOTE_RUNTIME_DIR:-${REMOTE_PROJECT_DIR}/course-content/runtime}"
REMOTE_OSSFS_MOUNT_ROOT="${REMOTE_OSSFS_MOUNT_ROOT:-${REMOTE_PROJECT_DIR}/data/runtime/ossfs/releases}"
REMOTE_BLOB_VIEW_ROOT="${REMOTE_BLOB_VIEW_ROOT:-${REMOTE_PROJECT_DIR}/data/runtime/blob-views}"
RUNTIME_DELIVERY_MODE="${RUNTIME_DELIVERY_MODE:-ossfs-blob-view}"
RUNTIME_RELEASE_ID="${RUNTIME_RELEASE_ID:-}"
RUNTIME_EXPECTED_ACTIVE_RELEASE="${RUNTIME_EXPECTED_ACTIVE_RELEASE:-}"
RUNTIME_VERIFICATION_RECEIPT="${RUNTIME_VERIFICATION_RECEIPT:-}"
RUNTIME_OSS_RAM_ROLE="${RUNTIME_OSS_RAM_ROLE:-}"
REMOTE_RUNTIME_PARENT_DIR="$(dirname "${REMOTE_RUNTIME_DIR}")"
REMOTE_AUTHORITY_CURRENT_POINTER="${REMOTE_AUTHORITY_CURRENT_POINTER:-${REMOTE_PROJECT_DIR}/course-content/authoring/knowledge/authority/current.json}"
if [[ "${RUNTIME_DELIVERY_MODE}" == "ossfs-blob-view" ]]; then
  REMOTE_PRODUCTION_CUTOVER_MARKER="${REMOTE_PRODUCTION_CUTOVER_MARKER:-${REMOTE_BLOB_VIEW_ROOT}/current/knowledge/production-cutover-transactions/current.json}"
else
  REMOTE_PRODUCTION_CUTOVER_MARKER="${REMOTE_PRODUCTION_CUTOVER_MARKER:-${REMOTE_RUNTIME_DIR}/knowledge/production-cutover-transactions/current.json}"
fi
LOCAL_TEXTBOOK_V2_RUNTIME_DIR="${LOCAL_RUNTIME_DIR}/resources/textbooks-v2"
REMOTE_TEXTBOOK_V2_RUNTIME_DIR="${REMOTE_RUNTIME_DIR}/resources/textbooks-v2"
LOCAL_TEXTBOOK_RETRIEVAL_INDEX_DIR="${LOCAL_RUNTIME_DIR}/resources/textbook-hybrid-retrieval/bge-m3"
REMOTE_TEXTBOOK_RETRIEVAL_INDEX_DIR="${REMOTE_RUNTIME_DIR}/resources/textbook-hybrid-retrieval/bge-m3"
REMOTE_RUNTIME_STAGING_DIR="${REMOTE_RUNTIME_DIR}.staging"
REMOTE_RUNTIME_SELECTION_LOCK="${REMOTE_RUNTIME_SELECTION_LOCK:-${REMOTE_PROJECT_DIR}/data/runtime/.act-runtime-selection.lock}"
LOCAL_RESOURCE_SET_HELPER="${ROOT_DIR}/scripts/release/textbook-resource-set.mjs"
LOCAL_RESOURCE_SET_CONFIG="${ROOT_DIR}/course-content/config/textbook-resource-set.json"
REMOTE_RESOURCE_SET_HELPER="${REMOTE_PROJECT_DIR}/scripts/textbook-resource-set.mjs"
REMOTE_RESOURCE_SET_CONFIG="${REMOTE_PROJECT_DIR}/course-content/config/textbook-resource-set.json"
# 应用发布不读取本地 resourceSet 书目；Runtime 走 runtime:publish / runtime:activate。
TEXTBOOK_V2_BOOK_IDS=""
TEXTBOOK_V2_BOOK_COUNT=""
TEXTBOOK_V2_REQUIRED_FILES="manifest.json navigation.json units.jsonl anchors.jsonl windows.jsonl anomalies.jsonl samples.jsonl"
TEXTBOOK_RETRIEVAL_REQUIRED_FILES="manifest.json windows.jsonl bodies.utf8 vectors.f32 lexical-terms.jsonl lexical-postings.bin build-report.json"
LOCAL_APP_DEPLOY_SCRIPT="${LOCAL_APP_DEPLOY_SCRIPT:-${ROOT_DIR}/deploy/podman/deploy.sh}"
REMOTE_APP_DEPLOY_SCRIPT="${REMOTE_APP_DEPLOY_SCRIPT:-${REMOTE_PROJECT_DIR}/scripts/4-deploy.sh}"
LOCAL_SERVICE_SCRIPT="${LOCAL_SERVICE_SCRIPT:-${ROOT_DIR}/deploy/podman/configure-service.sh}"
REMOTE_SERVICE_SCRIPT="${REMOTE_SERVICE_SCRIPT:-${REMOTE_PROJECT_DIR}/scripts/5-configure-service.sh}"
LOCAL_START_WRAPPER_SCRIPT="${LOCAL_START_WRAPPER_SCRIPT:-${ROOT_DIR}/deploy/podman/container-start-wrapper.sh}"
REMOTE_START_WRAPPER_SCRIPT="${REMOTE_START_WRAPPER_SCRIPT:-${REMOTE_PROJECT_DIR}/scripts/container-start-wrapper.sh}"
LOCAL_PROVENANCE_HELPER="${ROOT_DIR}/scripts/release/textbook-runtime-v2-provenance.mjs"
REMOTE_PROVENANCE_HELPER="${REMOTE_PROJECT_DIR}/scripts/textbook-runtime-v2-provenance.mjs"
LOCAL_PROVENANCE_INPUT_HELPER="${ROOT_DIR}/scripts/release/textbook-runtime-input-provenance.mjs"
REMOTE_PROVENANCE_INPUT_HELPER="${REMOTE_PROJECT_DIR}/scripts/textbook-runtime-input-provenance.mjs"
LOCAL_ASSEMBLE_HELPER="${ROOT_DIR}/scripts/release/assemble-app-image.mjs"
REMOTE_ASSEMBLE_HELPER="${REMOTE_PROJECT_DIR}/scripts/assemble-app-image.mjs"
REMOTE_EXPORT_DB_SCRIPT="${REMOTE_EXPORT_DB_SCRIPT:-${REMOTE_PROJECT_DIR}/scripts/1-export-db.sh}"
REMOTE_LOAD_IMAGES_SCRIPT="${REMOTE_LOAD_IMAGES_SCRIPT:-${REMOTE_PROJECT_DIR}/scripts/2-load-images.sh}"
REMOTE_IMPORT_DB_SCRIPT="${REMOTE_IMPORT_DB_SCRIPT:-${REMOTE_PROJECT_DIR}/scripts/3-import-db.sh}"
REMOTE_NGINX_SCRIPT="${REMOTE_NGINX_SCRIPT:-${REMOTE_PROJECT_DIR}/scripts/6-configure-nginx.sh}"
PUBLIC_URL="${PUBLIC_URL:-https://act.adapt-learn.online/}"
APP_NAME_HINT="${APP_NAME_HINT:-act-obe-app}"
DB_NAME_HINT="${DB_NAME_HINT:-act-obe-postgres}"
REDIS_NAME_HINT="${REDIS_NAME_HINT:-act-obe-redis}"
WORKER_NAME_HINT="${WORKER_NAME_HINT:-act-obe-worker}"
GC_NAME_HINT="${GC_NAME_HINT:-act-obe-submission-gc}"
REMOTE_APP_IMAGE="${REMOTE_APP_IMAGE:-localhost/act-obe-platform:20260301-amd64}"

REMOTE_TMP_TAR="${REMOTE_IMAGE_TAR}.tmp"
REMOTE_TMP_PROVENANCE_FILE="${REMOTE_PROVENANCE_FILE}.tmp"
REMOTE_TMP_PROVENANCE_HELPER="${REMOTE_PROVENANCE_HELPER}.tmp"
REMOTE_TMP_PROVENANCE_INPUT_HELPER="${REMOTE_PROVENANCE_INPUT_HELPER}.tmp"
REMOTE_TMP_RESOURCE_SET_HELPER="${REMOTE_RESOURCE_SET_HELPER}.tmp"
REMOTE_TMP_RESOURCE_SET_CONFIG="${REMOTE_RESOURCE_SET_CONFIG}.tmp"
REMOTE_TMP_APP_DEPLOY_SCRIPT="${REMOTE_APP_DEPLOY_SCRIPT}.tmp"
REMOTE_TMP_SERVICE_SCRIPT="${REMOTE_SERVICE_SCRIPT}.tmp"
REMOTE_TMP_START_WRAPPER_SCRIPT="${REMOTE_START_WRAPPER_SCRIPT}.tmp"
REMOTE_LOG_FILE="${REMOTE_LOG_FILE:-/tmp/act-obe-one-key.log}"
CUTOVER_STARTED=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-build)
      SKIP_BUILD=1
      shift
      ;;
    --campus)
      CAMPUS_APP=1
      shift
      ;;
    --app-only)
      DEPLOY_SCOPE="app"
      shift
      ;;
    -h|--help)
      cat <<'EOF'
用法: scripts/remote-deploy.sh [--skip-build] [--app-only] [--campus]

默认行为:
  1. 调用 scripts/build.sh 本地构建镜像
  2. 上传 deploy/images/act-obe.tar 到远端
  3. 绑定远端已物化的 Runtime view，执行应用部署并验证

本脚本只做应用部署，不会 rsync course-content/runtime。
更新 Runtime 请使用 npm run runtime:publish 与 npm run runtime:activate。
legacy-rsync 已退役。

选项:
  --skip-build   跳过本地构建，直接上传并部署现有镜像产物
  --app-only     与默认行为相同，保留兼容入口
  --campus       显式指定 SSH_TARGET 后，以相同增量包更新校内 local-blob-view 应用
EOF
      exit 0
      ;;
    *)
      fail "未知参数: $1"
      ;;
  esac
done

log() {
  printf '%s\n' "$*"
}

fail() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

if [[ "${DEPLOY_SCOPE}" != "app" ]]; then
  fail "remote-deploy.sh 只做应用部署。Runtime 请使用 npm run runtime:publish 与 npm run runtime:activate"
fi
if [[ "$CAMPUS_APP" == 1 && ! "$EXPLICIT_SSH_TARGET" =~ ^([a-zA-Z0-9_][a-zA-Z0-9_.-]*@)?[a-zA-Z0-9][a-zA-Z0-9_.-]*$ ]]; then
  fail "校内应用部署需要显式指定 SSH_TARGET"
fi
if [[ "${RUNTIME_DELIVERY_MODE}" == "legacy-rsync" ]]; then
  fail "legacy-rsync 已退役。更新 course-content/runtime 请使用 npm run runtime:publish 与 npm run runtime:activate"
fi

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    fail "缺少命令: $1"
  fi
}

local_sha256() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
    return 0
  fi

  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
    return 0
  fi

  fail "本机缺少 sha256sum/shasum，无法校验镜像文件"
}

remote() {
  ssh -o BatchMode=yes "${SSH_TARGET}" "$@"
}

remote_sha256() {
  remote "if command -v sha256sum >/dev/null 2>&1; then sha256sum '${1}' | awk '{print \$1}'; else shasum -a 256 '${1}' | awk '{print \$1}'; fi"
}

verify_remote_projections() {
  log "- 核验 ActKG Release 与 CourseCoverage Overlay 部署投影"
  remote "podman exec '${APP_NAME_HINT}' ./node_modules/.bin/tsx scripts/db/import-authoritative-actkg-release.ts --verify-only"
  remote "podman exec '${APP_NAME_HINT}' ./node_modules/.bin/tsx scripts/db/import-course-coverage-overlay.ts --verify-only"
  log "- 登记当前应用修订的资源绑定治理库存（不修改内容或绑定决策）"
  remote "podman exec '${APP_NAME_HINT}' ./node_modules/.bin/tsx scripts/db/import-canonical-resource-binding-shadow.ts"
  remote "podman exec '${APP_NAME_HINT}' ./node_modules/.bin/tsx scripts/db/import-canonical-resource-binding-shadow.ts --verify-only"
}

check_remote_textbook_v2_files() {
  local runtime_dir="${1:-${REMOTE_RUNTIME_DIR}}"
  remote "bash -lc '
set -euo pipefail
runtime_root=\"${runtime_dir}/resources/textbooks-v2\"
index_root=\"${runtime_dir}/resources/textbook-hybrid-retrieval/bge-m3\"
found=0
for candidate in \"\${runtime_root}\"/*; do
  [ -d \"\${candidate}\" ] || continue
  book_id=\$(basename \"\${candidate}\")
  case \" ${TEXTBOOK_V2_BOOK_IDS} \" in
    *\" \${book_id} \"*) ;;
    *) echo \"ERROR: unexpected textbook v2 runtime directory: \${book_id}\" >&2; exit 1 ;;
  esac
  found=\$((found + 1))
done
[ \"\${found}\" -eq \"${TEXTBOOK_V2_BOOK_COUNT}\" ]
for book_id in ${TEXTBOOK_V2_BOOK_IDS}; do
  for file_name in ${TEXTBOOK_V2_REQUIRED_FILES}; do
    test -f \"\${runtime_root}/\${book_id}/\${file_name}\"
  done
  grep -q \"schemaVersion.*structured-textbook-runtime.v2\" \"\${runtime_root}/\${book_id}/manifest.json\"
  grep -q \"sourceRevision.*${PROVENANCE_APP_REVISION:-__preflight_pending__}\" \"\${runtime_root}/\${book_id}/manifest.json\"
done
for file_name in ${TEXTBOOK_RETRIEVAL_REQUIRED_FILES}; do
  test -f \"\${index_root}/\${file_name}\"
done
grep -q \"formatVersion.*textbook-hybrid-retrieval.v1\" \"\${index_root}/manifest.json\"
grep -q \"sourceRevision.*${PROVENANCE_APP_REVISION:-__preflight_pending__}\" \"\${index_root}/manifest.json\"
'"
}

check_remote_runtime_pointer_absence() {
  local runtime_dir="${1:-${REMOTE_RUNTIME_DIR}}"
  remote "bash -lc '
set -euo pipefail
runtime_root=\"${runtime_dir}\"
for pointer in \
  knowledge/consumer-activation/current.json \
  knowledge/projection/current.json \
  knowledge/prerequisites/current.json \
  knowledge/authority-domain-shards/current.json; do
  if [ -e \"\${runtime_root}/\${pointer}\" ]; then
    echo \"ERROR: production runtime pointer must be absent: \${pointer}\" >&2
    exit 1
  fi
done
'"
}

check_remote_authority_current_pointer_absence() {
  remote "bash -lc '
set -euo pipefail
pointer=\"${REMOTE_AUTHORITY_CURRENT_POINTER}\"
if [ -e \"\${pointer}\" ] || [ -L \"\${pointer}\" ]; then
  echo \"ERROR: production legacy runtime must not contain host Authority current pointer: \${pointer}\" >&2
  exit 1
fi
'"
}

check_remote_blob_view() {
  local view_dir="${1:-${REMOTE_BLOB_VIEW_ROOT}/current}"
  remote "bash -lc '
set -euo pipefail
view=\"${view_dir}\"
if [ ! -d \"\${view}\" ]; then
  echo \"ERROR: ossfs-blob-view 缺少已物化 current view: \${view}\" >&2
  echo \"ERROR: 更新 runtime 请使用 npm run runtime:publish 与 npm run runtime:activate，不要 rsync course-content/runtime\" >&2
  exit 1
fi
if [ ! -e \"\${view}/.act-runtime-release.v2.json\" ] && [ ! -L \"\${view}/.act-runtime-release.v2.json\" ]; then
  echo \"ERROR: ossfs-blob-view 缺少 v2 身份工件: \${view}/.act-runtime-release.v2.json\" >&2
  exit 1
fi
if [ ! -e \"\${view}/.act-runtime-release-materialization.v1.json\" ] && [ ! -L \"\${view}/.act-runtime-release-materialization.v1.json\" ]; then
  echo \"ERROR: ossfs-blob-view 缺少物化 receipt: \${view}/.act-runtime-release-materialization.v1.json\" >&2
  exit 1
fi
helper=\"\${view}/.act-runtime-blobs\"
if [ ! -d \"\${helper}\" ] || [ -L \"\${helper}\" ]; then
  echo \"ERROR: ossfs-blob-view 缺少真实 helper 目录: \${helper}\" >&2
  exit 1
fi
findmnt -rn -M \"\${helper}\" -o FSTYPE | grep -Eq \"^fuse(\\.|\$)\"
findmnt -rn -M \"\${helper}\" -o OPTIONS | grep -Eq \"(^|,)ro(,|\$)\"
'"
}

check_container_blob_view() {
  remote "podman exec '${APP_NAME_HINT}' sh -lc '
set -eu
test -e /app/course-content/runtime/.act-runtime-release.v2.json
test -e /app/course-content/runtime/.act-runtime-release-materialization.v1.json
test -d /app/course-content/runtime/.act-runtime-blobs
'"
}

guard_no_committed_production_cutover() {
  if ! remote "bash -lc '
set -euo pipefail
marker=\"${REMOTE_PRODUCTION_CUTOVER_MARKER}\"
if [ -e \"\${marker}\" ] || [ -L \"\${marker}\" ]; then
  echo \"ERROR: committed production knowledge cutover marker is present: \${marker}\" >&2
  exit 1
fi
'"; then
    fail "检测到已提交的生产图谱切换；普通 Legacy 部署会删除 selector，必须使用切换感知的发布流程或先执行显式回滚"
  fi
}

check_container_textbook_v2_files() {
  remote "podman exec '${APP_NAME_HINT}' sh -lc '
set -eu
runtime_root=/app/course-content/runtime/resources/textbooks-v2
index_root=/app/course-content/runtime/resources/textbook-hybrid-retrieval/bge-m3
found=0
for candidate in \"\${runtime_root}\"/*; do
  [ -d \"\${candidate}\" ] || continue
  book_id=\$(basename \"\${candidate}\")
  case \" ${TEXTBOOK_V2_BOOK_IDS} \" in
    *\" \${book_id} \"*) ;;
    *) echo \"ERROR: unexpected mounted textbook v2 runtime directory: \${book_id}\" >&2; exit 1 ;;
  esac
  found=\$((found + 1))
done
[ \"\${found}\" -eq \"${TEXTBOOK_V2_BOOK_COUNT}\" ]
for book_id in ${TEXTBOOK_V2_BOOK_IDS}; do
  for file_name in ${TEXTBOOK_V2_REQUIRED_FILES}; do
    test -f \"\${runtime_root}/\${book_id}/\${file_name}\"
  done
  grep -q \"schemaVersion.*structured-textbook-runtime.v2\" \"\${runtime_root}/\${book_id}/manifest.json\"
  grep -q \"sourceRevision.*${PROVENANCE_APP_REVISION}\" \"\${runtime_root}/\${book_id}/manifest.json\"
done
for file_name in ${TEXTBOOK_RETRIEVAL_REQUIRED_FILES}; do
  test -f \"\${index_root}/\${file_name}\"
done
grep -q \"formatVersion.*textbook-hybrid-retrieval.v1\" \"\${index_root}/manifest.json\"
grep -q \"sourceRevision.*${PROVENANCE_APP_REVISION}\" \"\${index_root}/manifest.json\"
'"
}

stop_remote_runtime_consumers() {
  remote "bash -lc '
set -euo pipefail
mkdir -p "${REMOTE_PROJECT_DIR}/data/runtime"
exec 9>"${REMOTE_RUNTIME_SELECTION_LOCK}"
flock -x 9
for container in \
  \"${APP_NAME_HINT}\" \
  \"${WORKER_NAME_HINT}\" \
  \"${GC_NAME_HINT}\" \
  act-obe-submission-scanner; do
  if podman container exists \"\${container}\"; then
    podman stop -t 30 \"\${container}\" >/dev/null
  fi
done
for container in \
  \"${APP_NAME_HINT}\" \
  \"${WORKER_NAME_HINT}\" \
  \"${GC_NAME_HINT}\" \
  act-obe-submission-scanner; do
  if podman ps --format \"{{.Names}}\" | grep -Fxq \"\${container}\"; then
    echo \"ERROR: runtime consumer still running: \${container}\" >&2
    exit 1
  fi
done
'"
}

wait_for_remote_http() {
  local max_wait="${1:-120}"
  local elapsed=0

  while [[ "${elapsed}" -lt "${max_wait}" ]]; do
    if remote "bash -lc '
set -euo pipefail
. \"${REMOTE_PROJECT_DIR}/data/runtime/act-obe.env\"
curl -fsS \"http://127.0.0.1:\${APP_PORT}/api/readyz\" >/dev/null
'"; then
      return 0
    fi

    sleep 3
    elapsed=$((elapsed + 3))
  done

  return 1
}

wait_for_public_http() {
  local max_wait="${1:-120}"
  local elapsed=0

  while [[ "${elapsed}" -lt "${max_wait}" ]]; do
    if curl -fsS "${PUBLIC_URL}" >/dev/null; then
      return 0
    fi

    sleep 3
    elapsed=$((elapsed + 3))
  done

  return 1
}

wait_for_public_session_api() {
  local max_wait="${1:-120}"
  local elapsed=0

  while [[ "${elapsed}" -lt "${max_wait}" ]]; do
    if curl -fsS "${PUBLIC_URL%/}/api/auth/session" >/dev/null; then
      return 0
    fi

    sleep 3
    elapsed=$((elapsed + 3))
  done

  return 1
}

recover_prisma_migration_state() {
  log "- 检测到应用可能卡在 Prisma 迁移阶段，检查失败记录并停止服务"
  remote "bash -lc '
set -euo pipefail
set -a
[ -f \"${REMOTE_PROJECT_DIR}/.env.server\" ] && . \"${REMOTE_PROJECT_DIR}/.env.server\"
[ -f \"${REMOTE_PROJECT_DIR}/.env\" ] && . \"${REMOTE_PROJECT_DIR}/.env\"
. \"${REMOTE_PROJECT_DIR}/data/runtime/act-obe.env\"
set +a

APP_CONTAINER_REAL=\${APP_CONTAINER:-${APP_NAME_HINT}}
DB_CONTAINER_REAL=\${DB_CONTAINER:-${DB_NAME_HINT}}
NETWORK_NAME_REAL=\${NETWORK_NAME:-act-obe-net}
DB_USER_REAL=\${DB_USER:-\${POSTGRES_USER:-act_user}}
DB_NAME_REAL=\${DB_NAME:-\${POSTGRES_DB:-act_obe}}
DB_PASSWORD_REAL=\${DB_PASSWORD:-\${POSTGRES_PASSWORD:-}}
APP_IMAGE_REAL=\$(podman inspect \"\${APP_CONTAINER_REAL}\" --format \"{{.ImageName}}\")
DATABASE_URL_REAL=\$(podman inspect \"\${APP_CONTAINER_REAL}\" --format \"{{range .Config.Env}}{{println .}}{{end}}\" | grep \"^DATABASE_URL=\" | head -n 1 | cut -d= -f2-)

FAILED_MIGRATIONS=\$(podman exec -e PGPASSWORD=\"\${DB_PASSWORD_REAL}\" \"\${DB_CONTAINER_REAL}\" \
  psql -U \"\${DB_USER_REAL}\" -d \"\${DB_NAME_REAL}\" -tA -c \"select migration_name from _prisma_migrations where finished_at is null and rolled_back_at is null order by started_at;\")

if [ -n \"\${FAILED_MIGRATIONS}\" ]; then
  podman stop \"\${APP_CONTAINER_REAL}\" >/dev/null 2>&1 || true
  echo "ERROR: Prisma migration failed; application stopped. Manual migration repair is required:" >&2
  printf '%s\n' \"\${FAILED_MIGRATIONS}\" >&2
  exit 1
fi

if podman exec -e PGPASSWORD=\"\${DB_PASSWORD_REAL}\" \"\${DB_CONTAINER_REAL}\" \
  psql -U \"\${DB_USER_REAL}\" -d \"\${DB_NAME_REAL}\" -tA -c \"select 1 from information_schema.tables where table_schema=\\\$\\\$public\\\$\\\$ and table_name=\\\$\\\$PlatformSetting\\\$\\\$;\" | grep -qx 1; then
  if ! podman exec -e PGPASSWORD=\"\${DB_PASSWORD_REAL}\" \"\${DB_CONTAINER_REAL}\" \
    psql -U \"\${DB_USER_REAL}\" -d \"\${DB_NAME_REAL}\" -tA -c \"select 1 from _prisma_migrations where migration_name=\\\$\\\$20260303142500_add_platform_settings\\\$\\\$ and finished_at is not null limit 1;\" | grep -qx 1; then
    echo "ERROR: PlatformSetting 表已存在但 Prisma 迁移记录缺失；停止自动修复，请人工核对 schema 与 _prisma_migrations 后再部署。" >&2
    exit 1
  fi
fi

podman restart \"\${APP_CONTAINER_REAL}\" >/dev/null
'"
}

print_remote_diagnostics() {
  log
  log "[diagnostics] 远端部署日志尾部"
  remote "test -f '${REMOTE_LOG_FILE}' && tail -n 120 '${REMOTE_LOG_FILE}' || true" || true

  log
  log "[diagnostics] systemd 服务状态"
  remote "systemctl --no-pager --full status act-obe-stack.service || true" || true

  log
  log "[diagnostics] 容器状态"
  remote "podman ps -a --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}' || true" || true

  log
  log "[diagnostics] Nginx 状态"
  remote "systemctl --no-pager --full status nginx || true" || true
}

handle_failure() {
  local exit_code="$1"
  log
  log "部署流程失败，退出码: ${exit_code}"
  log "未执行 course-content/runtime rsync；保持当前远端 runtime 选择"
  if [[ "$CAMPUS_APP" == 1 ]]; then
    log "请核对校内应用、worker 与 /api/readyz，保留上一镜像以供回退"
  elif [[ "${CUTOVER_STARTED}" == "1" ]]; then
    print_remote_diagnostics
  else
    log "本地预检未通过，尚未开始远端 runtime 切换"
  fi
}

on_error() {
  local exit_code=$?
  trap - ERR EXIT
  handle_failure "${exit_code}"
  exit "${exit_code}"
}

on_exit() {
  local exit_code=$?
  if [[ "${exit_code}" -eq 0 ]]; then
    return
  fi
  trap - ERR EXIT
  handle_failure "${exit_code}"
  exit "${exit_code}"
}

trap on_error ERR
trap on_exit EXIT

require_cmd bash
require_cmd ssh
require_cmd scp
require_cmd curl
require_cmd python3
require_cmd node

log "[1/5] 本地构建"
if [[ "${SKIP_BUILD}" == "1" ]]; then
  log "已启用 --skip-build，跳过本地构建，直接使用现有镜像产物"
else
  OUTPUT_TAR="${LOCAL_IMAGE_TAR}" IMAGE_TAG="${REMOTE_APP_IMAGE}" \
    bash "${ROOT_DIR}/scripts/build.sh"
fi

[[ -s "${LOCAL_IMAGE_TAR}" ]] || fail "本地镜像产物不存在或为空: ${LOCAL_IMAGE_TAR}"
[[ -f "${LOCAL_PROVENANCE_FILE}" ]] || fail "本地镜像缺少 provenance sidecar: ${LOCAL_PROVENANCE_FILE}"
[[ -f "${LOCAL_PROVENANCE_HELPER}" ]] || fail "本地教材 runtime provenance helper 不存在"
[[ -f "${LOCAL_PROVENANCE_INPUT_HELPER}" ]] || fail "本地教材 runtime input provenance helper 不存在"
[[ -f "${LOCAL_RESOURCE_SET_HELPER}" ]] || fail "本地教材 resourceSet helper 不存在"
[[ -f "${LOCAL_RESOURCE_SET_CONFIG}" ]] || fail "本地教材 resourceSet 配置不存在"

node "${LOCAL_PROVENANCE_HELPER}" verify-image \
  --image-tar "${LOCAL_IMAGE_TAR}" \
  --sidecar "${LOCAL_PROVENANCE_FILE}"
PROVENANCE_DEPLOYMENT_SCOPE="$(
  node "${LOCAL_PROVENANCE_HELPER}" print-field \
    --sidecar "${LOCAL_PROVENANCE_FILE}" \
    --field deploymentScope
)"
[[ "${PROVENANCE_DEPLOYMENT_SCOPE}" == "app-only" ]] \
  || fail "--app-only 必须使用 deploymentScope=app-only 的镜像 provenance"
PROVENANCE_APP_REVISION="$(
  node "${LOCAL_PROVENANCE_HELPER}" print-field \
    --sidecar "${LOCAL_PROVENANCE_FILE}" \
    --field appRevision
)"
PROVENANCE_RUNTIME_REVISION=""
PROVENANCE_RUNTIME_DIGEST=""
PROVENANCE_INDEX_REVISION=""
PROVENANCE_INDEX_DIGEST=""
if [[ "${PROVENANCE_DEPLOYMENT_SCOPE}" == "runtime-bound" ]]; then
  PROVENANCE_RUNTIME_REVISION="$(
    node "${LOCAL_PROVENANCE_HELPER}" print-field \
      --sidecar "${LOCAL_PROVENANCE_FILE}" \
      --field runtimeSourceRevision
  )"
  PROVENANCE_RUNTIME_DIGEST="$(
    node "${LOCAL_PROVENANCE_HELPER}" print-field \
      --sidecar "${LOCAL_PROVENANCE_FILE}" \
      --field runtimeDigest
  )"
  PROVENANCE_INDEX_REVISION="$(
    node "${LOCAL_PROVENANCE_HELPER}" print-field \
      --sidecar "${LOCAL_PROVENANCE_FILE}" \
      --field indexSourceRevision
  )"
  PROVENANCE_INDEX_DIGEST="$(
    node "${LOCAL_PROVENANCE_HELPER}" print-field \
      --sidecar "${LOCAL_PROVENANCE_FILE}" \
      --field indexDigest
  )"
fi

LOCAL_SHA="$(local_sha256 "${LOCAL_IMAGE_TAR}")"
log "本地镜像: ${LOCAL_IMAGE_TAR}"
log "本地 SHA256: ${LOCAL_SHA}"

IMAGE_KIND="$(python3 "${ROOT_DIR}/scripts/release/split-app-image.py" kind --image-tar "${LOCAL_IMAGE_TAR}")"
LOCAL_RUNNER_OS_TAR=""
REMOTE_RUNNER_OS_TAR=""
if [[ "${IMAGE_KIND}" == "bundle" ]]; then
  BUNDLE_RUNNER_OS_REV="$(python3 "${ROOT_DIR}/scripts/release/split-app-image.py" print-field \
    --bundle "${LOCAL_IMAGE_TAR}" --field runnerOsRev)"
  [[ "${BUNDLE_RUNNER_OS_REV}" =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]*$ ]] || fail "运行系统镜像版本无效"
  LOCAL_RUNNER_OS_TAR="$(dirname "${LOCAL_IMAGE_TAR}")/act-obe-runner-os-${BUNDLE_RUNNER_OS_REV}.tar"
  [[ -s "${LOCAL_RUNNER_OS_TAR}" ]] || fail "缺少与应用增量包配套的运行系统镜像: ${LOCAL_RUNNER_OS_TAR}"
  REMOTE_RUNNER_OS_TAR="${REMOTE_IMAGES_DIR}/act-obe-runner-os-${BUNDLE_RUNNER_OS_REV}.tar"
  log "应用包类型: 增量包；运行系统镜像 ${LOCAL_RUNNER_OS_TAR}"
elif [[ "${IMAGE_KIND}" == "docker-image" ]]; then
  log "应用包类型: 完整 docker 镜像"
else
  fail "无法识别的应用镜像包: ${LOCAL_IMAGE_TAR}"
fi

log
if [[ "${CAMPUS_APP}" == 1 ]]; then
  log "[2/5] 校验校内应用部署脚本与本地挂载"
  [[ "${IMAGE_KIND}" == bundle ]] || fail "校内装配器只接受 app-image-bundle.v1"
  [[ "${REMOTE_APP_IMAGE}" =~ ^localhost/act-obe-platform:([a-zA-Z0-9][a-zA-Z0-9._-]{0,127})$ ]] || fail "校内应用镜像标签无效"
  version="${BASH_REMATCH[1]}"
  [[ "${REMOTE_PROJECT_DIR}" == /home/projects/act && "${REMOTE_IMAGES_DIR}" == /home/projects/act/images ]] \
    || fail "校内应用部署目录无效"
  REMOTE_IMAGE_TAR="${REMOTE_IMAGES_DIR}/act-obe-${version}.tar"
  REMOTE_PROVENANCE_FILE="${REMOTE_IMAGE_TAR}.provenance.json"
  REMOTE_TMP_TAR="${REMOTE_IMAGE_TAR}.tmp-$$"
  REMOTE_TMP_PROVENANCE_FILE="${REMOTE_PROVENANCE_FILE}.tmp-$$"
  [[ "$APP_NAME_HINT" == act-obe-app ]] || fail "校内只支持当前应用容器"
  CAMPUS_OPERATOR="${ROOT_DIR}/scripts/release/deploy-campus-app.sh"
  CAMPUS_DEPLOY_SHA="$(local_sha256 "${LOCAL_APP_DEPLOY_SCRIPT}")"
  CAMPUS_PREVIOUS="$(remote bash -s -- preflight "${CAMPUS_DEPLOY_SHA}" < "${CAMPUS_OPERATOR}")"
  [[ "${CAMPUS_PREVIOUS}" =~ ^[0-9a-f]{64}$ ]] || fail "未识别当前校内应用"
  if remote "test -e '${REMOTE_IMAGE_TAR}'"; then
    [[ "$(remote_sha256 "${REMOTE_IMAGE_TAR}")" == "${LOCAL_SHA}" ]] || fail "已存在同名异内容的校内应用包"
  fi
  scp -q "${LOCAL_PROVENANCE_FILE}" "${SSH_TARGET}:${REMOTE_TMP_PROVENANCE_FILE}"
  [[ "$(remote_sha256 "${REMOTE_TMP_PROVENANCE_FILE}")" == "$(local_sha256 "${LOCAL_PROVENANCE_FILE}")" ]] \
    || fail "校内 provenance 摘要不一致"
  remote "mv '${REMOTE_TMP_PROVENANCE_FILE}' '${REMOTE_PROVENANCE_FILE}'"
else
  log "[2/5] 同步部署脚本"
  [[ -f "${LOCAL_APP_DEPLOY_SCRIPT}" ]] || fail "本地应用部署脚本不存在: ${LOCAL_APP_DEPLOY_SCRIPT}"
  [[ -f "${LOCAL_SERVICE_SCRIPT}" ]] || fail "本地 systemd 配置脚本不存在: ${LOCAL_SERVICE_SCRIPT}"
  [[ -f "${LOCAL_START_WRAPPER_SCRIPT}" ]] || fail "本地容器启动包装脚本不存在: ${LOCAL_START_WRAPPER_SCRIPT}"

  remote "mkdir -p '${REMOTE_IMAGES_DIR}' '${REMOTE_RUNTIME_PARENT_DIR}' '$(dirname "${REMOTE_APP_DEPLOY_SCRIPT}")' '$(dirname "${REMOTE_PROVENANCE_HELPER}")' '$(dirname "${REMOTE_RESOURCE_SET_CONFIG}")'"

  scp -q "${LOCAL_PROVENANCE_FILE}" "${SSH_TARGET}:${REMOTE_TMP_PROVENANCE_FILE}"
  remote "mv '${REMOTE_TMP_PROVENANCE_FILE}' '${REMOTE_PROVENANCE_FILE}'"
  scp -q "${LOCAL_PROVENANCE_HELPER}" "${SSH_TARGET}:${REMOTE_TMP_PROVENANCE_HELPER}"
  remote "mv '${REMOTE_TMP_PROVENANCE_HELPER}' '${REMOTE_PROVENANCE_HELPER}'"
  scp -q "${LOCAL_PROVENANCE_INPUT_HELPER}" "${SSH_TARGET}:${REMOTE_TMP_PROVENANCE_INPUT_HELPER}"
  remote "mv '${REMOTE_TMP_PROVENANCE_INPUT_HELPER}' '${REMOTE_PROVENANCE_INPUT_HELPER}'"
  scp -q "${LOCAL_RESOURCE_SET_HELPER}" "${SSH_TARGET}:${REMOTE_TMP_RESOURCE_SET_HELPER}"
  remote "mv '${REMOTE_TMP_RESOURCE_SET_HELPER}' '${REMOTE_RESOURCE_SET_HELPER}'"
  scp -q "${LOCAL_RESOURCE_SET_CONFIG}" "${SSH_TARGET}:${REMOTE_TMP_RESOURCE_SET_CONFIG}"
  remote "mv '${REMOTE_TMP_RESOURCE_SET_CONFIG}' '${REMOTE_RESOURCE_SET_CONFIG}'"

  log "- ossfs-blob-view：不传输 runtime 内容"
  log "- --app-only：保留当前 runtime 选择，不传输或变更 runtime 内容"

  scp -q "${LOCAL_APP_DEPLOY_SCRIPT}" "${SSH_TARGET}:${REMOTE_TMP_APP_DEPLOY_SCRIPT}"
  remote "chmod +x '${REMOTE_TMP_APP_DEPLOY_SCRIPT}' && mv '${REMOTE_TMP_APP_DEPLOY_SCRIPT}' '${REMOTE_APP_DEPLOY_SCRIPT}'"

  scp -q "${LOCAL_SERVICE_SCRIPT}" "${SSH_TARGET}:${REMOTE_TMP_SERVICE_SCRIPT}"
  remote "chmod +x '${REMOTE_TMP_SERVICE_SCRIPT}' && mv '${REMOTE_TMP_SERVICE_SCRIPT}' '${REMOTE_SERVICE_SCRIPT}'"

  scp -q "${LOCAL_START_WRAPPER_SCRIPT}" "${SSH_TARGET}:${REMOTE_TMP_START_WRAPPER_SCRIPT}"
  remote "chmod +x '${REMOTE_TMP_START_WRAPPER_SCRIPT}' && mv '${REMOTE_TMP_START_WRAPPER_SCRIPT}' '${REMOTE_START_WRAPPER_SCRIPT}'"
  scp -q "${LOCAL_ASSEMBLE_HELPER}" "${SSH_TARGET}:${REMOTE_PROJECT_DIR}/scripts/assemble-app-image.mjs.tmp"
  remote "mv '${REMOTE_PROJECT_DIR}/scripts/assemble-app-image.mjs.tmp' '${REMOTE_ASSEMBLE_HELPER}'"
  remote "mkdir -p '${REMOTE_PROJECT_DIR}/scripts/runtime-release'"
  for media_storage_helper in check-media-storage-image.py runtime_media_storage.py; do
    scp -q "${ROOT_DIR}/scripts/runtime-release/${media_storage_helper}" \
      "${SSH_TARGET}:${REMOTE_PROJECT_DIR}/scripts/runtime-release/${media_storage_helper}.tmp"
    remote "mv '${REMOTE_PROJECT_DIR}/scripts/runtime-release/${media_storage_helper}.tmp' '${REMOTE_PROJECT_DIR}/scripts/runtime-release/${media_storage_helper}'"
  done

  log "远端 runtime 目录: ${REMOTE_RUNTIME_DIR}"
  log "远端应用部署脚本: ${REMOTE_APP_DEPLOY_SCRIPT}"
  log "远端 systemd 配置脚本: ${REMOTE_SERVICE_SCRIPT}"
  log "远端容器启动包装脚本: ${REMOTE_START_WRAPPER_SCRIPT}"
fi

log
log "[3/5] 上传镜像"
REMOTE_EXISTING_SHA=""
if remote "test -f '${REMOTE_IMAGE_TAR}'"; then
  REMOTE_EXISTING_SHA="$(remote_sha256 "${REMOTE_IMAGE_TAR}")"
fi

if [[ "${REMOTE_EXISTING_SHA}" == "${LOCAL_SHA}" ]]; then
  REMOTE_FINAL_SHA="${REMOTE_EXISTING_SHA}"
  log "远端镜像已是相同 SHA256，跳过重复上传"
else
  remote "rm -f '${REMOTE_TMP_TAR}'"
  scp -q "${LOCAL_IMAGE_TAR}" "${SSH_TARGET}:${REMOTE_TMP_TAR}"

  REMOTE_TMP_SHA="$(remote_sha256 "${REMOTE_TMP_TAR}")"
  if [[ "${LOCAL_SHA}" != "${REMOTE_TMP_SHA}" ]]; then
    remote "rm -f '${REMOTE_TMP_TAR}'" || true
    fail "远端临时文件 SHA256 不一致，本地=${LOCAL_SHA}，远端=${REMOTE_TMP_SHA}"
  fi

  remote "mv '${REMOTE_TMP_TAR}' '${REMOTE_IMAGE_TAR}'"
  REMOTE_FINAL_SHA="$(remote_sha256 "${REMOTE_IMAGE_TAR}")"
  if [[ "${LOCAL_SHA}" != "${REMOTE_FINAL_SHA}" ]]; then
    fail "远端最终文件 SHA256 不一致，本地=${LOCAL_SHA}，远端=${REMOTE_FINAL_SHA}"
  fi
fi

log "远端镜像路径: ${REMOTE_IMAGE_TAR}"
log "远端 SHA256: ${REMOTE_FINAL_SHA}"
if [[ "${CAMPUS_APP}" == 0 ]]; then
  remote "cd '${REMOTE_PROJECT_DIR}' && node '${REMOTE_PROVENANCE_HELPER}' verify-image \
    --image-tar '${REMOTE_IMAGE_TAR}' \
    --sidecar '${REMOTE_PROVENANCE_FILE}'"
fi

if [[ "${IMAGE_KIND}" == "bundle" ]]; then
  log "上传运行系统镜像（远端已有相同文件时跳过）"
  REMOTE_RUNNER_OS_SHA=""
  if remote "test -f '${REMOTE_RUNNER_OS_TAR}'"; then
    REMOTE_RUNNER_OS_SHA="$(remote_sha256 "${REMOTE_RUNNER_OS_TAR}")"
  fi
  LOCAL_RUNNER_OS_SHA="$(local_sha256 "${LOCAL_RUNNER_OS_TAR}")"
  if [[ "${REMOTE_RUNNER_OS_SHA}" == "${LOCAL_RUNNER_OS_SHA}" ]]; then
    log "远端运行系统镜像已是相同 SHA256，跳过重复上传"
  else
    REMOTE_RUNNER_OS_TMP="${REMOTE_RUNNER_OS_TAR}.tmp"
    remote "rm -f '${REMOTE_RUNNER_OS_TMP}'"
    scp -q "${LOCAL_RUNNER_OS_TAR}" "${SSH_TARGET}:${REMOTE_RUNNER_OS_TMP}"
    REMOTE_RUNNER_OS_TMP_SHA="$(remote_sha256 "${REMOTE_RUNNER_OS_TMP}")"
    if [[ "${LOCAL_RUNNER_OS_SHA}" != "${REMOTE_RUNNER_OS_TMP_SHA}" ]]; then
      remote "rm -f '${REMOTE_RUNNER_OS_TMP}'" || true
      fail "运行系统镜像 SHA256 不一致，本地=${LOCAL_RUNNER_OS_SHA}，远端=${REMOTE_RUNNER_OS_TMP_SHA}"
    fi
    remote "mv '${REMOTE_RUNNER_OS_TMP}' '${REMOTE_RUNNER_OS_TAR}'"
  fi
fi

if [[ "${CAMPUS_APP}" == 1 ]]; then
  log "[4/5] 校内装配并切换应用，保留本地运行时挂载"
  remote bash -s -- activate "${CAMPUS_DEPLOY_SHA}" "${REMOTE_IMAGE_TAR}" "${REMOTE_RUNNER_OS_TAR}" \
    "${REMOTE_APP_IMAGE}" "${LOCAL_SHA}" "${PROVENANCE_APP_REVISION}" "${CAMPUS_PREVIOUS}" < "${CAMPUS_OPERATOR}"
  verify_remote_projections
  log "[5/5] 校内应用与 worker 已切换，运行时保持原选择，应用修订 ${PROVENANCE_APP_REVISION}"
  exit 0
fi

log
log "[4/5] 远端部署"
remote "bash -lc 'set -euo pipefail
{
  if [ \"${IMAGE_KIND}\" = bundle ]; then
    echo \"[remote-deploy] Step 1/3: 在已装载的运行系统镜像上组装应用\"
    node \"${REMOTE_ASSEMBLE_HELPER}\" \
      --bundle \"${REMOTE_IMAGE_TAR}\" \
      --runner-os-tar \"${REMOTE_RUNNER_OS_TAR}\" \
      --image \"${REMOTE_APP_IMAGE}\"
  else
    echo \"[remote-deploy] Step 1/3: 装载已验证的应用镜像\"
    podman load -i \"${REMOTE_IMAGE_TAR}\"
  fi
  IMAGE_REVISION=\$(podman image inspect \"${REMOTE_APP_IMAGE}\" --format \"{{ index .Labels \\\"org.opencontainers.image.revision\\\" }}\")
  if [ \"\${IMAGE_REVISION}\" != \"${PROVENANCE_APP_REVISION}\" ]; then
    echo \"ERROR: loaded image revision mismatch: expected=${PROVENANCE_APP_REVISION} actual=\${IMAGE_REVISION}\" >&2
    exit 1
  fi
  echo \"[remote-deploy] Step 2/3: 替换应用与 worker，保留现有数据服务\"
  APP_IMAGE=\"${REMOTE_APP_IMAGE}\" \"${REMOTE_APP_DEPLOY_SCRIPT}\" --runtime-cutover-app-only
  echo \"[remote-deploy] Step 3/3: 更新 systemd 配置，保持已运行服务\"
  ACT_SERVICE_CONFIGURE_ONLY=1 \"${REMOTE_SERVICE_SCRIPT}\"
} 2>&1 | tee \"${REMOTE_LOG_FILE}\"'"

log "[5/5] 部署验证"

log "- 校验远端镜像文件"
remote "test -s '${REMOTE_IMAGE_TAR}'"
remote "test -f '${REMOTE_PROVENANCE_FILE}'"
remote "test -f '${REMOTE_PROVENANCE_HELPER}'"
remote "test -f '${REMOTE_PROVENANCE_INPUT_HELPER}'"
remote "test -f '${REMOTE_RESOURCE_SET_HELPER}'"
remote "test -f '${REMOTE_RESOURCE_SET_CONFIG}'"

log "- --app-only：跳过 runtime release 验证"
remote "test -d '${REMOTE_RUNTIME_DIR}'"

log "- 校验远端应用部署脚本已更新 runtime 挂载"
remote "grep -q '/app/course-content/runtime:ro' '${REMOTE_APP_DEPLOY_SCRIPT}'"

log "- 校验远端应用部署脚本已纳入 Redis 与 worker"
remote "grep -q 'redis-server --appendonly yes' '${REMOTE_APP_DEPLOY_SCRIPT}'"
remote "grep -q '/app-container-start-wrapper.sh worker' '${REMOTE_APP_DEPLOY_SCRIPT}'"

log "- 校验远端 systemd 配置脚本已更新数据库/Redis 等待逻辑"
remote "grep -q 'pg_isready' '${REMOTE_SERVICE_SCRIPT}'"
remote "grep -q 'APP_IMAGE=\${APP_IMAGE} ACT_KNOWLEDGE_DEPLOYMENT_MODE=\${ACT_KNOWLEDGE_DEPLOYMENT_MODE}' '${REMOTE_SERVICE_SCRIPT}'"

log "- 校验系统服务"
remote "test \"\$(systemctl is-active nginx)\" = active"
remote "test \"\$(systemctl is-active act-obe-stack.service)\" = active"

log "- 校验容器状态"
remote "podman ps --format '{{.Names}}' | grep -qx '${APP_NAME_HINT}'"
remote "podman ps --format '{{.Names}}' | grep -qx '${DB_NAME_HINT}'"
remote "podman ps --format '{{.Names}}' | grep -qx '${REDIS_NAME_HINT}'"
remote "podman ps --format '{{.Names}}' | grep -qx '${WORKER_NAME_HINT}'"
remote "podman ps --format '{{.Names}}\t{{.Status}}' | grep -E '^${DB_NAME_HINT}[[:space:]].*healthy'"

if remote "bash -lc 'set -a; [ -f \"${REMOTE_PROJECT_DIR}/.env.server\" ] && . \"${REMOTE_PROJECT_DIR}/.env.server\"; set +a; [ \"\${SKIP_WOLFRAM_READY_CHECK:-}\" = \"1\" ]'"; then
  log "- SKIP_WOLFRAM_READY_CHECK=1，跳过容器内 Wolfram Cloud MCP 就绪校验（Wolfram 云端计划维护窗口）"
else
  log "- 校验容器内 Wolfram Cloud MCP 就绪"
  remote "podman exec '${APP_NAME_HINT}' ./scripts/math-calc/check-wolfram-ready.sh"
fi

log "- 校验数据库连通性"
remote "bash -lc '
set -euo pipefail
set -a
[ -f \"${REMOTE_PROJECT_DIR}/.env.server\" ] && . \"${REMOTE_PROJECT_DIR}/.env.server\"
[ -f \"${REMOTE_PROJECT_DIR}/.env\" ] && . \"${REMOTE_PROJECT_DIR}/.env\"
. \"${REMOTE_PROJECT_DIR}/data/runtime/act-obe.env\"
set +a
DB_CONTAINER_REAL=\${DB_CONTAINER:-${DB_NAME_HINT}}
DB_USER_REAL=\${DB_USER:-\${POSTGRES_USER:-act_user}}
DB_NAME_REAL=\${DB_NAME:-\${POSTGRES_DB:-act_obe}}
DB_PASSWORD_REAL=\${DB_PASSWORD:-\${POSTGRES_PASSWORD:-}}
export PGPASSWORD=\"\${DB_PASSWORD_REAL}\"
podman exec \"\${DB_CONTAINER_REAL}\" psql -U \"\${DB_USER_REAL}\" -d \"\${DB_NAME_REAL}\" -tAc \"select 1;\" | grep -qx 1
'"

verify_remote_projections

log "- 校验 runtime 知识图谱已同步到数据库"
remote "bash -lc '
set -euo pipefail
set -a
[ -f \"${REMOTE_PROJECT_DIR}/.env.server\" ] && . \"${REMOTE_PROJECT_DIR}/.env.server\"
[ -f \"${REMOTE_PROJECT_DIR}/.env\" ] && . \"${REMOTE_PROJECT_DIR}/.env\"
. \"${REMOTE_PROJECT_DIR}/data/runtime/act-obe.env\"
set +a
DB_CONTAINER_REAL=\${DB_CONTAINER:-${DB_NAME_HINT}}
DB_USER_REAL=\${DB_USER:-\${POSTGRES_USER:-act_user}}
DB_NAME_REAL=\${DB_NAME:-\${POSTGRES_DB:-act_obe}}
DB_PASSWORD_REAL=\${DB_PASSWORD:-\${POSTGRES_PASSWORD:-}}
export PGPASSWORD=\"\${DB_PASSWORD_REAL}\"
podman exec \"\${DB_CONTAINER_REAL}\" psql -U \"\${DB_USER_REAL}\" -d \"\${DB_NAME_REAL}\" -tAc \"select count(*) from \\\"KnowledgeNode\\\" where id in ('\\''性能指标_1_1'\\'', '\\''根轨迹_1_1'\\'', '\\''传统设计四联图校正_4_47004'\\'') and \\\"isActive\\\" = true;\" | grep -qx 3
'"

log "- 校验 Redis 连通性"
remote "podman exec '${REDIS_NAME_HINT}' redis-cli ping | grep -qx PONG"
remote "podman exec '${REDIS_NAME_HINT}' redis-cli CONFIG GET maxmemory-policy | tail -n 1 | grep -qx 'noeviction'"

log "- 校验应用与 worker 容器环境变量"
remote "podman inspect '${APP_NAME_HINT}' --format '{{.Config.Image}}' | grep -qx '${REMOTE_APP_IMAGE}'"
remote "podman inspect '${APP_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^KONLING_SERVER_MODE_CONTEXT_SECRET='"
remote "podman inspect '${APP_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^REDIS_URL=redis://${REDIS_NAME_HINT}\\.dns\\.podman:6379$'"
remote "podman inspect '${APP_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^DATABASE_URL=.*connection_limit=10&pool_timeout=20'"
remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^KONLING_SERVER_MODE_CONTEXT_SECRET='"
remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^REDIS_URL=redis://${REDIS_NAME_HINT}\\.dns\\.podman:6379$'"
MATH_DOCUMENT_GRADING_WORKER_REQUIRED="$(remote "podman inspect '${APP_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^MATH_DOCUMENT_GRADING_WORKER_REQUIRED=//p' | tail -n 1")"
case "${MATH_DOCUMENT_GRADING_WORKER_REQUIRED}" in
  1|true|yes)
    MATH_DOCUMENT_GRADING_WORKER_REQUIRED=true
    ;;
  0|false|no)
    MATH_DOCUMENT_GRADING_WORKER_REQUIRED=false
    ;;
  *)
    fail "远端应用容器的 MATH_DOCUMENT_GRADING_WORKER_REQUIRED 缺失或无效"
    ;;
esac
if [[ "${MATH_DOCUMENT_GRADING_WORKER_REQUIRED}" =~ ^(1|true|yes)$ ]]; then
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^MATH_DOCUMENT_GRADING_WORKER_REQUIRED=(1|true|yes)$'"
else
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^MATH_DOCUMENT_GRADING_WORKER_REQUIRED=(0|false|no)$'"
fi
if [[ "${MATH_DOCUMENT_GRADING_WORKER_REQUIRED}" =~ ^(1|true|yes)$ ]]; then
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^SUBMISSION_S3_ENDPOINT='"
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^SUBMISSION_SCANNER_MODE=s3-object-tag$'"
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^SUBMISSION_SCANNER_ACCESS_KEY='"
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^MATHPIX_APP_ID='"
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -q '^MATHPIX_APP_KEY='"
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^(AI_API_KEY|SILICONFLOW_API_KEY)='"
  remote "podman inspect '${APP_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^GRADING_AUDIT_SECRET=.+$'"
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^GRADING_AUDIT_SECRET=.+$'"
  remote "podman inspect '${GC_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^GRADING_AUDIT_SECRET=.+$'"
  remote "podman inspect '${APP_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^GRADING_LIFECYCLE_LOOKUP_SECRET=.+$'"
  remote "podman inspect '${WORKER_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^GRADING_LIFECYCLE_LOOKUP_SECRET=.+$'"
  remote "podman inspect '${GC_NAME_HINT}' --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -Eq '^GRADING_LIFECYCLE_LOOKUP_SECRET=.+$'"
fi

log "- 校验 worker 启动日志"
remote "podman logs --tail 120 '${WORKER_NAME_HINT}' | grep -q '\\[Worker\\] Data governance worker started'"
if [[ "${MATH_DOCUMENT_GRADING_WORKER_REQUIRED}" =~ ^(1|true|yes)$ ]]; then
  remote "podman logs --tail 120 '${WORKER_NAME_HINT}' | grep -q '\\[MathDocumentGrading\\] worker started'"
  remote "podman exec '${REDIS_NAME_HINT}' redis-cli get math-document-grading:worker:heartbeat | grep -qx ready"
  remote "podman exec '${REDIS_NAME_HINT}' redis-cli get math-document-grading:worker:capability | grep -q '\"configReady\":true'"
  remote "podman exec '${REDIS_NAME_HINT}' redis-cli get math-document-grading:worker:capability | grep -q '\"auditSecret\":true'"
else
  log "- 数学文档批改 worker 已禁用，跳过其专用健康检查"
fi

log "- 校验 scheduler 已注册 BullMQ 任务"
remote "podman exec '${REDIS_NAME_HINT}' redis-cli --scan --pattern 'bull:*' | grep -q 'bull:'"

log "- 校验应用本机端口响应"
if ! wait_for_remote_http 180; then
  recover_prisma_migration_state
  wait_for_remote_http 180 || fail "应用容器在自愈后仍未就绪"
fi

log "- 校验公网首页"
wait_for_public_http 120 || fail "公网首页未在预期时间内恢复"

log "- 校验公网认证会话接口"
wait_for_public_session_api 120 || fail "公网认证会话接口未在预期时间内恢复"

log "- 校验公网 readyz 健康接口"
readyz_response="$(curl -fsS "${PUBLIC_URL%/}/api/readyz")"
if [[ "${MATH_DOCUMENT_GRADING_WORKER_REQUIRED}" =~ ^(1|true|yes)$ ]]; then
  printf '%s\n' "$readyz_response" | python3 "${ROOT_DIR}/scripts/lib/validate-readyz.py" true
else
  printf '%s\n' "$readyz_response" | python3 "${ROOT_DIR}/scripts/lib/validate-readyz.py" false
fi

log "- 校验学生画像 fence 收敛（版本演进后须完成迁移收尾）"
if remote "bash -lc '
set -euo pipefail
set -a
[ -f \"${REMOTE_PROJECT_DIR}/.env.server\" ] && . \"${REMOTE_PROJECT_DIR}/.env.server\"
set +a
podman exec \"${APP_NAME_HINT}\" ./node_modules/.bin/tsx scripts/db/verify-cumulative-portrait-fence-readiness.ts
'" >/tmp/portrait-fence-verify.log 2>&1; then
  log "  画像 fence 已收敛，学生画像可读"
else
  tail -n 5 /tmp/portrait-fence-verify.log || true
  fail "学生画像 fence 未收敛（migration-in-progress）：请按当前 PORTRAIT_V2_CALCULATION_VERSION 完成迁移收尾后重跑本验收（scripts/db/verify-cumulative-portrait-fence-readiness.ts）"
fi

if [[ "${PUBLIC_URL%/}" == "https://act.adapt-learn.online" ]]; then
  log "- 发布当前应用修订的 ESA 程序静态文件"
  remote bash -s -- "${PROVENANCE_APP_REVISION}" "${APP_NAME_HINT}"     < "${ROOT_DIR}/scripts/release/publish-esa-program-assets.sh"
fi

log
log "远端部署完成并验证通过"
log "  公网地址: ${PUBLIC_URL}"
log "  远端镜像: ${REMOTE_IMAGE_TAR}"
log "  SHA256: ${REMOTE_FINAL_SHA}"
log "  应用修订: ${PROVENANCE_APP_REVISION}"
if [[ "${PROVENANCE_DEPLOYMENT_SCOPE}" == "runtime-bound" ]]; then
  log "  教材 runtime 修订: ${PROVENANCE_RUNTIME_REVISION}"
  log "  教材 runtime digest: ${PROVENANCE_RUNTIME_DIGEST}"
  log "  教材检索索引修订: ${PROVENANCE_INDEX_REVISION}"
  log "  教材检索索引 digest: ${PROVENANCE_INDEX_DIGEST}"
else
  log "  runtime provenance: 未声明（app-only 部署保持远端现有 runtime）"
fi
