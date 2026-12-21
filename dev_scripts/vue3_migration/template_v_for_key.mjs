// Moves :key from the child of <template v-for> to the <template> itself, which
// is where Vue 3 requires it. Reports loops with zero or several keyed children.
import {
  ELEMENT,
  edit_templates,
  find_directive,
  report,
  with_leading_space,
} from "./lib.mjs";

edit_templates((node, parent, { path, html, output, at }) => {
  const v_for = find_directive(node, "for");
  if (
    node.tag !== "template" ||
    !v_for ||
    find_directive(node, "bind", "key")
  ) {
    return;
  }
  const keys = node.children
    .filter((child) => child.type === ELEMENT)
    .map((child) => find_directive(child, "bind", "key"))
    .filter(Boolean);
  if (keys.length !== 1) {
    report(
      path,
      node,
      `v-for="${v_for.exp.loc.source}" has ${keys.length} keys`,
    );
    return;
  }
  const [start, end] = with_leading_space(html, keys[0].loc);
  output.remove(at(start), at(end));
  output.appendLeft(at(v_for.loc.end.offset), ` ${keys[0].loc.source}`);
});
