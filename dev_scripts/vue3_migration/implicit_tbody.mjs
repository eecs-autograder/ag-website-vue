// Wraps rows that are direct children of <table> in <tbody>. Browsers add the
// element when parsing HTML, but Vue 3 creates exactly what the template says.
import { ELEMENT, edit_templates } from "./lib.mjs";

const is_row = (node) =>
  node.type === ELEMENT &&
  (node.tag === "tr" ||
    (node.tag === "template" &&
      node.children.some((c) => c.type === ELEMENT && c.tag === "tr")));

edit_templates((node, parent, { output, at }) => {
  if (node.tag !== "table") {
    return;
  }
  const rows = node.children.filter(is_row);
  if (rows.length) {
    output.appendRight(at(rows[0].loc.start.offset), "<tbody>\n");
    output.appendLeft(at(rows.at(-1).loc.end.offset), "\n</tbody>");
  }
});
