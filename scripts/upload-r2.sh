#!/usr/bin/env bash
# Upload every .mp4 under public/ to a Cloudflare R2 bucket, keeping the same
# path as the key (public/media/work/x.mp4 -> media/work/x.mp4).
#
#   npx wrangler login                     # once, in your browser
#   bash scripts/upload-r2.sh ayoub-media  # bucket name
#
# The bucket is created if missing, gets the CORS rule from scripts/r2-cors.json
# and its public r2.dev URL is turned on. Put that URL in NEXT_PUBLIC_MEDIA_URL
# (.env.local and Vercel > Settings > Environment Variables).
set -euo pipefail
cd "$(dirname "$0")/.."
BUCKET="${1:?usage: upload-r2.sh <bucket-name>}"
W="npx --yes wrangler@4"

$W r2 bucket create "$BUCKET" 2>/dev/null || echo "bucket $BUCKET already exists"
$W r2 bucket cors set "$BUCKET" --file scripts/r2-cors.json --force
$W r2 bucket dev-url enable "$BUCKET" --force || true

find public -name '*.mp4' -print0 | while IFS= read -r -d '' f; do
  key="${f#public/}"
  echo "-> $key ($(du -h "$f" | cut -f1))"
  $W r2 object put "$BUCKET/$key" --file "$f" --content-type video/mp4 \
    --cache-control "public, max-age=31536000, immutable" --remote
done

echo
$W r2 bucket dev-url get "$BUCKET"
echo "Set NEXT_PUBLIC_MEDIA_URL to the URL above (no trailing slash)."
