#!/usr/bin/env sh
# Create .env from .env.example and fill in generated secrets when empty.
set -eu
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

gen() { openssl rand -base64 32 | tr -d '\n'; }

for key in AUTH_SECRET ENCRYPTION_KEY; do
  if grep -qE "^${key}=$" .env; then
    value="$(gen)"
    # Use a delimiter that cannot appear in base64.
    sed -i.bak "s|^${key}=$|${key}=${value}|" .env && rm -f .env.bak
    echo "Generated ${key}"
  fi
done
