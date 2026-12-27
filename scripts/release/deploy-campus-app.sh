#!/usr/bin/env bash
# 由 deploy:app -- --campus 经标准输入发送。仅更新校内 local-blob-view 应用与 worker。
set -euo pipefail
operation="${1:?preflight or activate}"
deploy_hash="${2:?expected application deploy script checksum}"
shift 2
cd /home/projects/act
test -d images
test -d data/runtime/blob-views/current
test -x deploy/podman/deploy.sh
printf '%s  deploy/podman/deploy.sh\n' "$deploy_hash" | sha256sum -c - >/dev/null
# 校内已安装的 v1 装配器，变更需重新核对元数据和逐层校验行为。
printf '%s  deploy/podman/assemble-app-image.py\n' 'c838be86299b2f20d14d9f18c1e0d2e30b63d1f154e4cc9085a6f9eb25896bab' | sha256sum -c - >/dev/null
command -v python3 >/dev/null
command -v flock >/dev/null
systemctl is-active --quiet nginx
podman exec act-obe-app node -e 'if (process.env.RUNTIME_DELIVERY_MODE !== "local-blob-view") process.exit(1)'
if [[ "$operation" == preflight ]]; then
  podman inspect act-obe-app --format '{{.Image}}'
  exit 0
fi
[[ "$operation" == activate && $# == 6 ]]
bundle="$1"
runner="$2"
image="$3"
digest="$4"
revision="$5"
previous="$6"
exec 9>>data/runtime/.act-runtime-selection.lock
flock -n 9
test "$(podman inspect act-obe-app --format '{{.Image}}')" = "$previous"
python3 -c '
import json, sys
with open(sys.argv[1]) as stream:
    receipt = json.load(stream)
if (receipt.get("deploymentScope"), receipt.get("imageTarSha256"), receipt.get("appRevision")) != ("app-only", sys.argv[2], sys.argv[3]):
    sys.exit("校内应用交付凭据不匹配")
' "$bundle.provenance.json" "$digest" "$revision"
printf '%s  %s\n' "$digest" "$bundle" | sha256sum -c -
runtime=$(readlink -e data/runtime/blob-views/current)
test -d "$runtime"
python3 deploy/podman/assemble-app-image.py --bundle "$bundle" --runner-os-tar "$runner" --image "$image" 9>&-
test "$(podman image inspect "$image" --format '{{ index .Labels "org.opencontainers.image.revision" }}')" = "$revision"
test "$(podman inspect act-obe-app --format '{{.Image}}')" = "$previous"
test "$(podman inspect act-obe-worker --format '{{.Image}}')" = "$previous"
test "$(readlink -f data/runtime/blob-views/current)" = "$runtime"
# 校内 local-blob-view 无公网出口。只在这次激活中传入校内的外部探测设置，
# 防止旧容器停止后因无法访问 Wolfram Cloud 而中断。保留其余就绪校验。
SKIP_WOLFRAM_READY_CHECK=1 APP_IMAGE="$image" deploy/podman/deploy.sh --runtime-cutover-app-only
test "$(readlink -f data/runtime/blob-views/current)" = "$runtime"
expected=$(podman image inspect "$image" --format '{{.Id}}')
for service in act-obe-app act-obe-worker; do
  test "$(podman inspect "$service" --format '{{.Image}}')" = "$expected"
  test "$(podman inspect "$service" --format '{{.State.Running}}')" = true
  podman inspect "$service" --format '{{range .Mounts}}{{.Destination}} {{.RW}}{{println}}{{end}}' \
    | grep -Fxq '/app/course-content/runtime false'
done
systemctl is-active --quiet nginx
curl -fsS --retry 12 --retry-delay 3 --retry-connrefused --max-time 12 http://127.0.0.1:8084/api/readyz \
  | python3 -c 'import sys,json; r=json.load(sys.stdin); sys.exit(0 if r.get("app") and r.get("db") and r.get("redis") and r.get("runtime",{}).get("ready") and r.get("mathDocumentGradingWorker",{}).get("ready") else 1)'
podman exec act-obe-app ./node_modules/.bin/tsx scripts/db/verify-cumulative-portrait-fence-readiness.ts >/dev/null
