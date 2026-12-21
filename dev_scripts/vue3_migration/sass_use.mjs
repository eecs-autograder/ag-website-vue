// @import -> @use "..." as *. Unlike @import, @use doesn't pass on what the
// imported file itself uses, so files that relied on that get an extra @use.
import node_path from "node:path";
import fs from "node:fs";
import scss from "postcss-scss";
import { edit_file, find_files } from "./lib.mjs";

const scss_files = find_files("src", ".scss");

// The variable, mixin, class or placeholder that a top-level node defines.
function defined_name(node) {
  if (node.type === "decl" && node.prop.startsWith("$")) {
    return node.prop;
  }
  if (node.type === "atrule" && node.name === "mixin") {
    return node.params.split("(")[0].trim();
  }
  if (node.type === "rule" && /^[.%][\w-]+$/.test(node.selector)) {
    return node.selector;
  }
  return null;
}

// Path -> names that other files can use.
const definitions = new Map(
  scss_files.map((path) => {
    const { nodes } = scss.parse(fs.readFileSync(path, "utf8"));
    return [path, new Set(nodes.map(defined_name).filter(Boolean))];
  }),
);

function convert(path, css, start, output) {
  const root = scss.parse(css);
  const imports = [];
  const used = new Set();
  const local = new Set();
  root.walk((node) => {
    if (node.type === "atrule" && node.name === "import") {
      imports.push(node);
      return;
    }
    local.add(defined_name(node));
    if (node.type === "atrule" && ["include", "extend"].includes(node.name)) {
      used.add(node.params.split("(")[0].trim());
    }
    const values = [node.value, node.params, node.selector].filter(Boolean);
    for (const [variable] of values.join(" ").matchAll(/\$[\w-]+/g)) {
      used.add(variable);
    }
  });

  const urls = [...new Set(imports.map((node) => node.params.slice(1, -1)))];
  const resolved = urls.map((url) =>
    url.startsWith("@/")
      ? `src/${url.slice(2)}`
      : node_path.join(node_path.dirname(path), url),
  );
  const missing = [...definitions].filter(
    ([file, names]) =>
      file !== path &&
      !resolved.includes(file) &&
      [...used].some((name) => names.has(name) && !local.has(name)),
  );
  const all = [...missing.map(([file]) => file.replace("src/", "@/")), ...urls];
  if (!all.length) {
    return;
  }

  // @use has to come first in the file. Most imports already do.
  const statements = all.map((url) => `@use "${url}" as *;`).join("\n");
  const [first] = imports;
  const in_place = first !== undefined && first === root.first;
  if (!in_place) {
    output.appendLeft(start, `${statements}\n\n`);
  }
  for (const node of imports) {
    const from = start + node.source.start.offset;
    const to = start + node.source.end.offset;
    if (in_place && node === first) {
      output.update(from, to, statements);
    } else {
      output.remove(from, to + 1);
    }
  }
}

for (const path of scss_files) {
  edit_file(path, (source, output) => convert(path, source, 0, output));
}
for (const path of find_files("src", ".vue")) {
  edit_file(path, (source, output) => {
    for (const match of source.matchAll(/^<style[^>]*>\n([^]*?)^<\/style>/gm)) {
      const start = match.index + match[0].indexOf("\n") + 1;
      convert(path, match[1], start, output);
    }
  });
}
