#!/bin/bash
# Runs the class component codemod (a submodule) on src/, and formats the result.
set -e -o pipefail

here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../.."

(
    cd vue-class-to-composition
    npm ci --silent --no-audit --no-fund
    npx babel src --out-dir dist --extensions .ts
)
node vue-class-to-composition/bin/cli folder src
"$here/format.sh"
