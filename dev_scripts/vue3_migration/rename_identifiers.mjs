// Usage: rename_identifiers.mjs old=new...
// Renames identifiers in all scripts in src/ and tests/.
import {
  edit_file,
  find_files,
  parse_script,
  script_ranges,
  traverse,
} from "./lib.mjs";

const names = new Map(process.argv.slice(2).map((arg) => arg.split("=")));

for (const path of [
  ...find_files("src", ".vue", ".ts"),
  ...find_files("tests", ".ts"),
]) {
  edit_file(path, (source, output) => {
    for (const { start, end } of script_ranges(path, source)) {
      const done = new Set();
      traverse(parse_script(source.slice(start, end)), {
        Identifier({ node }) {
          if (names.has(node.name) && !done.has(node.start)) {
            done.add(node.start);
            const from = start + node.start;
            output.update(from, from + node.name.length, names.get(node.name));
          }
        },
      });
    }
  });
}
