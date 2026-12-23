#!/usr/bin/env bash
# Run on the ACT application gateway after the application is healthy.
set -euo pipefail

revision="${1:?expected application revision}"
container="${2:?application container}"
[[ "$revision" =~ ^[a-f0-9]{40}$ ]]
[[ "$container" =~ ^[a-zA-Z0-9_-]+$ ]]
public_root=/var/www/act-public-program/app-static
site_config=/etc/nginx/conf.d/act-adapt-learn.conf
current_rules=/etc/nginx/act-program-current.rules
static_host=https://static.adapt-learn.online

exec 9>/run/lock/act-program-assets.lock
flock -x 9
[[ "$(podman exec "$container" cat /app/.app-revision)" == "$revision" ]]
scratch="$(mktemp -d "$public_root/.stage.XXXXXX")"
config_scratch="$(mktemp -d /etc/nginx/.act-program.XXXXXX)"
trap 'rm -rf "$scratch" "$config_scratch"' EXIT

mkdir -p "$scratch/extract" "$scratch/publish/static"
podman exec "$container" tar -C /app/.next -cf - static | tar -xf - -C "$scratch/extract"
while IFS= read -r -d '' source; do
  relative="${source#"$scratch/extract/static/"}"
  target="$scratch/publish/static/$relative"
  install -D -m 0644 "$source" "$target"
  case "$source" in
    *.js|*.css|*.wasm|*.bin)
      gzip -n -k -9 "$target"
      ;;
  esac
done < <(find "$scratch/extract/static" -type f \( -name '*.js' -o -name '*.css' -o -name '*.wasm' -o -name '*.bin' -o -name '*.woff2' -o -name '*.woff' \) -print0)

for extension in js css wasm bin; do
  find "$scratch/publish/static" -type f -name "*.$extension" -print -quit | grep -q .
done

destination="$public_root/$revision/_next"
install -d -m 0755 "$public_root/$revision" "$destination"
if [[ -d "$destination/static" ]]; then
  diff -qr "$scratch/publish/static" "$destination/static"
else
  mv -T "$scratch/publish/static" "$destination/static"
fi

for extension in js css wasm bin; do
  sample="$(find "$destination/static" -type f -name "*.$extension" -print -quit)"
  asset_url="$static_host/app-static/$revision/_next/${sample#"$destination/"}"
  curl -fsS --compressed --retry 2 --max-time 25 "$asset_url" -o "$scratch/probe"
  cmp "$sample" "$scratch/probe"
done

cp -p "$site_config" "$config_scratch/site.before"
if [[ -f "$current_rules" ]]; then
  cp -p "$current_rules" "$config_scratch/rules.before"
fi

# Only staged public assets (JS/CSS/WASM/BIN/WOFF2/WOFF) can match. The worker guards
# and retained revisions in the enclosing location still handle same-origin workers and old clients.
cat > "$config_scratch/rules" <<EOF
if (-f $public_root/$revision\$uri) {
    expires off;
    add_header Cache-Control "no-store" always;
    return 307 $static_host/app-static/$revision\$uri\$is_args\$args;
}
EOF

python3 - "$site_config" "$current_rules" "$config_scratch/site" <<'PY_CONFIG'
from pathlib import Path
import re
import sys

site, rules, candidate = map(Path, sys.argv[1:])
data = site.read_text()
marker = f"        include {rules};\n"
guard = '        if ($uri ~ "(/turbopack-worker-|\\.worker\\.)") { break; }\n'
if data.count(marker) > 1 or (marker not in data and data.count(guard) != 1):
    raise SystemExit("ACT static location worker guard missing or ambiguous")
updated = data if marker in data else data.replace(guard, guard + marker, 1)
legacy_wasm_block = re.compile(
    r'\n[ \t]*if \(\$uri = /_next/static/media/index_bg\.3vh7rj01drfyh\.wasm\) \{[^{}]*\}\n',
)
updated = legacy_wasm_block.sub('\n', updated)
candidate.write_text(updated)
PY_CONFIG

[[ "$(podman exec "$container" cat /app/.app-revision)" == "$revision" ]]
chmod 0644 "$config_scratch/rules"
chmod --reference="$site_config" "$config_scratch/site"
mv -f "$config_scratch/rules" "$current_rules"
mv -f "$config_scratch/site" "$site_config"
if ! nginx -t || ! systemctl reload nginx; then
  mv -f "$config_scratch/site.before" "$site_config"
  if [[ -f "$config_scratch/rules.before" ]]; then
    mv -f "$config_scratch/rules.before" "$current_rules"
  else
    rm -f "$current_rules"
  fi
  nginx -t && systemctl reload nginx
  exit 1
fi

printf 'ESA program assets activated: %s\n' "$revision"
