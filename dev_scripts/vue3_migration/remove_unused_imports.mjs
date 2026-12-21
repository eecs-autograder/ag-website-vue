// Removes imported names that a .vue or .ts file in src/ never refers to.
// Side-effect imports (import "x") are kept.
import {
  edit_file,
  find_files,
  kebab_case,
  parse_script,
  script_ranges,
  template_range,
  traverse,
} from "./lib.mjs";

for (const path of find_files("src", ".vue", ".ts")) {
  edit_file(path, (source, output) => {
    const imports = [];
    const used = new Set();
    const used_in_template = new Set();
    for (const { start, end } of script_ranges(path, source)) {
      traverse(parse_script(source.slice(start, end)), {
        ImportDeclaration(node_path) {
          imports.push({ node: node_path.node, offset: start });
          node_path.skip();
        },
        Identifier: ({ node }) => void used.add(node.name),
      });
    }

    // Templates can always use imported types. <script setup> also exposes all
    // other imports to the template.
    const template = template_range(source);
    if (template) {
      const words = source.includes("<script setup")
        ? /[\w$-]+/g
        : /(?<=\bas )[\w$]+/g;
      const html = source.slice(template.start, template.end);
      for (const [word] of html.matchAll(words)) {
        used_in_template.add(word);
      }
    }
    const is_used = ({ local: { name } }) =>
      used.has(name) ||
      used_in_template.has(name) ||
      used_in_template.has(kebab_case(name));

    for (const { node, offset } of imports) {
      const kept = node.specifiers.filter(is_used);
      if (kept.length === node.specifiers.length) {
        continue;
      }
      if (kept.length === 0) {
        const after = offset + node.end;
        output.remove(
          offset + node.start,
          source[after] === "\n" ? after + 1 : after,
        );
        continue;
      }
      const text = (specifier) =>
        source.slice(offset + specifier.start, offset + specifier.end);
      const named = kept.filter((s) => s.type === "ImportSpecifier").map(text);
      const others = kept.filter((s) => s.type !== "ImportSpecifier").map(text);
      const clauses = [
        ...others,
        ...(named.length ? [`{ ${named.join(", ")} }`] : []),
      ];
      const keyword = node.importKind === "type" ? "import type" : "import";
      output.update(
        offset + node.start,
        offset + node.source.start,
        `${keyword} ${clauses.join(", ")} from `,
      );
    }
  });
}
