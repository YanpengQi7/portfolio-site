#!/usr/bin/env bash
# Move posts from content/scheduled to content/blog once their `date:` has arrived (Pacific time).
set -euo pipefail
cd "$(dirname "$0")/.."
today="${TODAY:-$(TZ=America/Los_Angeles date +%F)}"
shopt -s nullglob
for post in content/scheduled/*.md; do
  due="$(sed -nE "s/^date: *[\"']?([0-9]{4}-[0-9]{2}-[0-9]{2})[\"']? *$/\1/p" "$post" | head -n 1)"
  name="$(basename "$post")"
  if [[ -z "$due" ]]; then
    echo "error: $name has no date like 2026-12-31" >&2
    exit 1
  fi
  if [[ "$due" > "$today" ]]; then
    echo "waiting: $name is due $due"
  elif [[ -e "content/blog/$name" ]]; then
    echo "error: content/blog/$name already exists" >&2
    exit 1
  else
    git mv "$post" "content/blog/$name"
    echo "published: $name"
  fi
done
