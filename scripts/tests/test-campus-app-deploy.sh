#!/usr/bin/env bash
# 在隔离夹具中使用真实增量包解析、来源证明、摘要和上传流程。禁止网络访问。
set -euo pipefail
cd "$(dirname "$0")/../.."
fixture="$(mktemp -d)"
trap 'rm -rf "$fixture"' EXIT
if grep -nE '(remote |ssh |node - ).*<<' scripts/{remote-deploy.sh,release/deploy-campus-app.sh}; then
  echo "请用版本化脚本文件经标准输入传送操作" >&2
  exit 1
fi
export FIXTURE="$fixture" SSH_TARGET=fixture.invalid
export REMOTE_PROJECT_DIR=/home/projects/act REMOTE_IMAGES_DIR=/home/projects/act/images
export REMOTE_APP_IMAGE=localhost/act-obe-platform:1.3.0-1111111111
export LOCAL_IMAGE_TAR="$fixture/image.tar" LOCAL_PROVENANCE_FILE="$fixture/receipt.json"
export PATH="$fixture/bin:$PATH"
mkdir "$fixture/bin" "$fixture/images"
mkdir -p "$fixture/deploy/podman"
cat > "$fixture/deploy/podman/deploy.sh" <<'PODMAN'
#!/usr/bin/env bash
set -eu
[[ "$APP_IMAGE" == "$REMOTE_APP_IMAGE" && "$#" == 1 && "$1" == --runtime-cutover-app-only ]]
if [[ "${SKIP_WOLFRAM_READY_CHECK:-}" != 1 ]]; then
  echo 'campus fixture: Wolfram Cloud MCP unreachable' >&2
  exit 82
fi
touch "$FIXTURE/activated"
PODMAN
chmod +x "$fixture/deploy/podman/deploy.sh"
cat > "$fixture/bin/ssh" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ "$1" == -o && "$2" == BatchMode=yes && "$3" == fixture.invalid ]] || exit 81
shift 3
printf '%s\n' "$*" >> "$FIXTURE/commands"
if [[ "$1" == bash ]]; then
  script="$(cat)"
  bash -n <<<"$script"
  if [[ "$4" == activate ]]; then
    [[ "$script" == *"--runtime-cutover-app-only"* ]]
    shift 2
    [[ "$script" != *"--db-only"* && "$script" != *"configure-service.sh"* ]]
    [[ "$script" == *"assemble-app-image.py"* && "$script" == *"api/readyz"* ]]
    [[ "$4" == /home/projects/act/images/act-obe-1.3.0-1111111111.tar ]]
    [[ "$5" == /home/projects/act/images/act-obe-runner-os-2026-08-01.1.tar ]]
    [[ "$6" == "$REMOTE_APP_IMAGE" && "$8" == 1111111111111111111111111111111111111111 ]]
    # 从 SSH 下发的脚本取出激活命令，在禁外网夹具中检查传给部署入口的环境与参数。
    launch="$(printf '%s\n' "$script" | grep -E '^([A-Z_]+=1 )*APP_IMAGE="\$image" deploy/podman/deploy\.sh --runtime-cutover-app-only$')"
    [[ -n "$launch" && "$launch" != *$'\n'* ]]
    (
      cd "$FIXTURE"
      unset SKIP_WOLFRAM_READY_CHECK
      image="$6" bash -eu -c "$launch"
    )
  else
    [[ "$4" == preflight && "$script" == *local-blob-view* && "$script" == *sha256sum* ]]
    test ! -f "$FIXTURE/wrong-mode"
    printf 'a%.0s' {1..64}
  fi
  exit 0
fi
if [[ "$1" == "podman exec 'act-obe-app' ./node_modules/.bin/tsx scripts/db/"* ]]; then
  test -f "$FIXTURE/activated"
  printf '%s\n' "$1" >> "$FIXTURE/projections"
  exit 0
fi
[[ "$1" == *"/home/projects/act/images/"* ]]
command="$(printf '%s' "$1" | sed "s|/home/projects/act/images/|$FIXTURE/images/|g")"
bash -eu -c "$command"
MOCK
cat > "$fixture/bin/scp" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ "$1" == -q && "$3" == fixture.invalid:/home/projects/act/images/* ]]
target="$FIXTURE/images/$(basename "$3")"
cp "$2" "$target"
if [[ -e "$FIXTURE/corrupt" && "$2" == "$LOCAL_IMAGE_TAR" ]]; then printf bad >> "$target"; fi
MOCK
chmod +x "$fixture/bin/"*
printf '%s' '{"schema":"act.app-image-bundle.v1","runnerOsRev":"2026-08-01.1"}' > "$fixture/app-meta.json"
printf app > "$fixture/app-rootfs.tar.gz"
printf os > "$fixture/act-obe-runner-os-2026-08-01.1.tar"
COPYFILE_DISABLE=1 tar cf "$LOCAL_IMAGE_TAR" -C "$fixture" app-meta.json app-rootfs.tar.gz
node scripts/release/textbook-runtime-v2-provenance.mjs write-app-only-sidecar \
  --image-tar "$LOCAL_IMAGE_TAR" --output "$LOCAL_PROVENANCE_FILE" \
  --app-revision 1111111111111111111111111111111111111111 >/dev/null
deploy() {
  bash scripts/remote-deploy.sh --app-only --skip-build --campus > "$fixture/run.log" 2>&1
}
reject() {
  if deploy || [[ -f "$fixture/activated" ]]; then
    cat "$fixture/run.log" >&2
    exit 1
  fi
}
SSH_TARGET='' reject
test ! -e "$fixture/commands"
REMOTE_APP_IMAGE='localhost/act-obe-platform:bad/extra' reject
test ! -e "$fixture/commands"
touch "$fixture/wrong-mode"
reject
test -z "$(ls -A "$fixture/images")"
rm "$fixture/wrong-mode"
touch "$fixture/corrupt"
reject
grep -q '远端临时文件 SHA256 不一致' "$fixture/run.log"
rm "$fixture/corrupt"
deploy || { cat "$fixture/run.log" >&2; exit 1; }
test -e "$fixture/activated"
test "$(wc -l < "$fixture/projections")" -eq 4
grep -Fq 'import-authoritative-actkg-release.ts --verify-only' "$fixture/projections"
grep -Fq 'import-course-coverage-overlay.ts --verify-only' "$fixture/projections"
grep -q 'import-canonical-resource-binding-shadow.ts$' "$fixture/projections"
tail -1 "$fixture/projections" | grep -Fq 'import-canonical-resource-binding-shadow.ts --verify-only'
cmp "$LOCAL_IMAGE_TAR" "$fixture/images/act-obe-1.3.0-1111111111.tar"
rm "$fixture/activated"
printf different > "$fixture/images/act-obe-1.3.0-1111111111.tar"
reject
grep -q '同名异内容' "$fixture/run.log"
echo 'campus app deployment contract passed'
