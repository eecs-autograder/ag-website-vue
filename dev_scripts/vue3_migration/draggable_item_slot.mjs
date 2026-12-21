// vuedraggable 4 renders items with an #item slot instead of a v-for:
//   <draggable><div v-for="(x, i) of list" :key="x.pk">
//   <draggable item-key="pk"><template #item="{ element: x, index: i }"><div>
import {
  ELEMENT,
  edit_templates,
  find_directive,
  report,
  with_leading_space,
} from "./lib.mjs";

edit_templates((node, parent, { path, html, output, at }) => {
  if (node.tag !== "draggable") {
    return;
  }
  const children = node.children.filter((child) => child.type === ELEMENT);
  const [item] = children;
  const v_for = find_directive(item, "for");
  const key = find_directive(item, "bind", "key");
  const names = /^\(\s*(\w+)\s*,\s*(\w+)\s*\)\s+(of|in)\s/.exec(
    v_for?.exp.loc.source.trim() ?? "",
  );
  const item_key = /^\w+\.(\w+)$/.exec(key?.exp.content ?? "");
  if (children.length !== 1 || !names || !item_key) {
    report(path, node, "unsupported <draggable> content");
    return;
  }
  for (const directive of [v_for, key]) {
    const [start, end] = with_leading_space(html, directive.loc);
    output.remove(at(start), at(end));
  }
  output.appendLeft(
    at(node.props.at(-1).loc.end.offset),
    ` item-key="${item_key[1]}"`,
  );
  output.appendRight(
    at(item.loc.start.offset),
    `<template #item="{ element: ${names[1]}, index: ${names[2]} }">\n`,
  );
  output.appendLeft(at(item.loc.end.offset), "\n</template>");
});
