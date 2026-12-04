#!/bin/sh
# Builds the site and publishes it to attilde.com (S3 + CloudFront).
# Pages are always revalidated; assets are versioned (?v=hash) and cached for a year.
set -eu
cd "$(dirname "$0")"
BUCKET=s3://attilde.com
DISTRIBUTION=E1K5WTPVGKQQM8

node build.mjs
aws s3 cp dist "$BUCKET" --recursive --exclude "*.html" --cache-control "public, max-age=31536000"
aws s3 cp dist "$BUCKET" --recursive --exclude "*" --include "*.html" --cache-control "no-cache"
aws s3 sync dist "$BUCKET" --delete --size-only
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION" --paths "/*" --query Invalidation.Id --output text
