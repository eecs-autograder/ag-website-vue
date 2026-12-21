#!/bin/bash
# Formats src/ with the prettier version that is pinned for the migration.
set -e

here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../.."

"$here/node_modules/.bin/prettier" --write --no-editorconfig --log-level error \
    'src/**/*.{vue,ts,scss}'
