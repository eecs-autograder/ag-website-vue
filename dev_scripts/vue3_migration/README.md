# Vue 3 migration scripts

Most of the Vue 3 port is mechanical, so we make those changes with scripts.
Commits made by a script contain nothing else, and name the command:

```
Generated-by: dev_scripts/vue3_migration/run.sh slot_attributes
```

To review one of these commits, review the script and skim the diff. All other
commits were written by hand and need a normal review:

```
git log --reverse --invert-grep --grep='^Generated-by:' origin/pre-port-refactoring..
```

`./verify.sh` replays every generated commit and checks that the output is
identical. The same commands can be rerun on a newer base branch instead of
resolving conflicts in generated commits.

The transforms edit the source at AST node positions (Babel for scripts, Vue's
compiler for templates, PostCSS for styles). They print `NEEDS REVIEW` and leave
the code alone when they find something they can't decide.

| Command                                | Change                                          |
| -------------------------------------- | ----------------------------------------------- |
| `format.sh`                            | Prettier                                        |
| `convert_class_components.sh`          | Class components -> composition API (submodule) |
| `run.sh test_class_components`         | Class components in tests -> `defineComponent`  |
| `run.sh rename_identifiers old=new...` | Rename identifiers                              |
| `run.sh remove_unused_imports`         | Remove unused imports                           |
| `run.sh slot_attributes`               | `slot`, `slot-scope` -> `v-slot`                |
| `run.sh unwrap_lone_templates`         | `<template>` without a directive -> its content |
| `run.sh implicit_tbody`                | Add the `<tbody>` that browsers insert          |
| `run.sh native_modifier`               | Remove `.native`                                |
| `run.sh component_v_model`             | `value`, `input` -> `modelValue`, `update:...`  |
| `run.sh draggable_item_slot`           | vuedraggable 4 `#item` slot                     |
| `run.sh template_v_for_key`            | Move `:key` to `<template v-for>`               |
| `run.sh test_utils_2`                  | Vue Test Utils 1 -> 2                           |
| `run.sh sass_use`                      | `@import` -> `@use`                             |
| `run.sh sass_color`                    | `darken()`, etc. -> `color.adjust()`            |
| `run.sh eslint_fix`                    | `eslint --fix`                                  |
| `run.sh v_for_index_key`               | Add `:key="index"` to loops without a key       |
| `run.sh remove_unused_components`      | Remove unused entries in `components`           |
| `run.sh eslint_suggestions <rule> <n>` | Apply an ESLint suggestion everywhere           |

## What the scripts can't do

These needed a person (or an AI) to look at each case. None of the first four
cause a compile error, a type error, or a unit test failure.

- **Inline whitespace.** Vue 3 removes whitespace that contains a newline between
  two elements. This only matters between inline elements, which depends on CSS.
- **Array watchers.** Vue 2 watchers of an array also ran on `push()`, etc. In
  Vue 3 this needs `{ deep: 1 }`, but only if the array is ever mutated.
- **Objects that must not be proxies**, e.g. Chart.js instances.
- **Scoped styles.** Vue 2 applied a component's scoped styles to its slot content
  in some cases. Vue 3 needs `:slotted()`.
- **`@extend` across Sass modules.** With `@use`, a selector like `.footer .button`
  no longer includes classes in other modules that extend `.button`.
- **Types.** vue-tsc now checks templates. Most errors are missing null checks, but
  some are real bugs.
