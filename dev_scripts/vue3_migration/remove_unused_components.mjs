// Removes entries in `components: { ... }` that the template never uses. Run
// remove_unused_imports.mjs afterwards.
import {
  edit_file,
  find_files,
  kebab_case,
  parse_script,
  script_ranges,
  template_range,
  traverse,
  walk_elements,
} from "./lib.mjs";

for (const path of find_files("src", ".vue")) {
  edit_file(path, (source, output) => {
    const template = template_range(source);
    const tags = new Set();
    walk_elements(source.slice(template.start, template.end), (node) =>
      tags.add(node.tag),
    );
    if (tags.has("component")) {
      return; // <component :is> can refer to any of them
    }
    for (const { start, end } of script_ranges(path, source)) {
      traverse(parse_script(source.slice(start, end)), {
        ObjectProperty({ node, parentPath }) {
          if (
            node.key.name !== "components" ||
            !parentPath.parentPath.isCallExpression()
          ) {
            return;
          }
          for (const component of node.value.properties) {
            const name = component.key.name ?? component.key.value;
            if (!tags.has(name) && !tags.has(kebab_case(name))) {
              const after = start + component.end;
              output.remove(
                start + component.start,
                source[after] === "," ? after + 1 : after,
              );
            }
          }
        },
      });
    }
  });
}
