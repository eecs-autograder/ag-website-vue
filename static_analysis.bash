#!/usr/bin/env bash
set -ex

# Most of the unit tests are not linted yet, to keep the diffs of the Vue 3
# migration small. Add them here (or replace the list with 'tests') later.
tests=(
    'tests/e2e'
    'tests/test_components/test_collapsible_section.ts'
    'tests/test_components/test_new_validated_form.ts'
    'tests/test_components/test_new_validated_input.ts'
    'tests/test_composables'
    'tests/test_order_syncer.ts'
)

npx eslint --max-warnings 0 src '*.ts' '*.mjs' "${tests[@]}"

npx prettier --check --no-editorconfig src '*.ts' '*.js' '*.mjs' "${tests[@]}"

./check_subscribe_unsubscribe.py 'src/**/*.vue'
