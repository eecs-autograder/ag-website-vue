#!/bin/bash
# Usage: run.sh <transform> [args...]
# Runs one transform on src/ and tests/, and formats src/.
set -e -o pipefail

here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../.."

node "$here/$1.mjs" "${@:2}"
"$here/format.sh"
