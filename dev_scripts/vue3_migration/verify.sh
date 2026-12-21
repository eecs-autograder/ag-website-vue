#!/bin/bash
# Usage: verify.sh [<base>..<tip>]
# Replays each commit that has a "Generated-by: <command>" trailer: checks out
# its parent, runs the command, and checks that the result is identical to the
# commit. Needs an `npm ci` in this directory and in the repository root.
set -e -o pipefail

here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
range=${1:-origin/pre-port-refactoring..HEAD}

work=$(mktemp -d)
trap 'git -C "$root" worktree remove --force "$work/tree"' EXIT
git -C "$root" worktree add --quiet --detach "$work/tree" HEAD
cd "$work/tree"

failed=0
for commit in $(git -C "$root" rev-list --reverse "$range"); do
    command=$(git log -1 --format='%(trailers:key=Generated-by,valueonly)' "$commit")
    if [ -z "$command" ]; then
        continue
    fi

    git checkout --quiet --force --detach "$commit^"
    ln -sfn "$here/node_modules" dev_scripts/vue3_migration/node_modules
    ln -sfn "$root/node_modules" node_modules
    for module in ag-client-typescript vue-class-to-composition; do
        git -C "$root/$module" archive "$(git rev-parse "HEAD:$module")" \
            | tar -x -C "$module"
    done
    if [ -d "$root/ag-client-typescript/dist" ]; then
        ln -sfn "$root/ag-client-typescript/dist" ag-client-typescript/dist
    fi

    bash -c "$command" > "$work/log" 2>&1 || true
    if git diff --quiet "$commit" -- src tests; then
        result="ok       "
    else
        result="DIFFERENT"
        failed=1
    fi
    echo "$result $(git log -1 --format='%h %s' "$commit")"
done
exit $failed
