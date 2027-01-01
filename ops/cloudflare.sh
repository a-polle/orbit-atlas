#!/bin/bash
# Publishes Orbit Atlas on Cloudflare Pages. The site is public.
#   ops/cloudflare.sh stage     copy the committed files and check them, upload nothing
#   ops/cloudflare.sh release   stage, then upload
#   ops/cloudflare.sh orbits    upload fresh orbit records and newest file days with the files of the last release
project=orbit-atlas-eo
base=${XDG_DATA_HOME:-$HOME/.local/share}/orbit-atlas-public
mkdir -p "$base" || exit 1
exec 9> "$base/lock"
flock -n 9 || { echo "Another upload is running"; exit 1; }

case "$1" in
  stage|release)
    cd "$(dirname "$0")/.." || exit 1
    # A release is always the reviewed state on main.
    [ "$1" = stage ] && commit=HEAD || commit=main
    site=$base/stage
    rm -rf "$site" && mkdir -p "$site" || exit 1
    git archive "$commit" dist ops | tar -x -C "$site" || exit 1
    # Only the smaller WebP version of this picture is shown.
    rm -f "$site/dist/art/goes19.png" ;;
  orbits) site=$base/live ;;
  *) sed -n '2,5s/^# //p' "$0"; exit 2 ;;
esac

cd "$site" || exit 1
# A release can go out with the committed orbit records if the feed is down.
node ops/refresh.mjs || [ "$1" != orbits ] || exit 1
# The days of the newest files are a bonus. The old ones stay if this fails.
[ ! -f ops/newest.mjs ] || timeout 120 node ops/newest.mjs || echo "The newest files were not checked"
for file in index.html _headers elements.json app.js; do
  [ -s "dist/$file" ] || { echo "$file is missing, nothing uploaded"; exit 1; }
done
[ -z "$(find dist -type f -size +25M)" ] || { echo "A file is larger than 25 MiB, nothing uploaded"; exit 1; }
echo "$(find dist -type f | wc -l) files, $(du -sh dist | cut -f1)"
[ "$1" = stage ] && exit

WRANGLER_HIDE_BANNER=true npx --yes wrangler@4.177.0 pages deploy dist --project-name "$project" --branch main --commit-dirty=true --commit-message "Orbit Atlas $1" || exit 1
# Orbit updates use this copy, so an unreleased build never goes out with them.
if [ "$1" = release ]; then
  rm -rf "$base/live" && mv "$site" "$base/live" || exit 1
fi
