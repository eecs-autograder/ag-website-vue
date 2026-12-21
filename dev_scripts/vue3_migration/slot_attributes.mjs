// slot="name" and slot-scope="props" -> <template #name="props">
import { edit_templates, find_attribute, with_leading_space } from "./lib.mjs";

edit_templates(
  (node, parent, { html, output, at }) => {
    const slot = find_attribute(node, "slot");
    const scope = find_attribute(node, "slot-scope");
    if (!slot && !scope) {
      return;
    }
    const name = slot ? slot.value.content : "default";
    const directive = scope ? `#${name}="${scope.value.content}"` : `#${name}`;

    for (const attribute of [slot, scope]) {
      if (attribute) {
        const [start, end] = with_leading_space(html, attribute.loc);
        output.remove(at(start), at(end));
      }
    }
    if (node.tag === "template") {
      const after_tag = at(node.loc.start.offset) + "<template".length;
      output.appendLeft(after_tag, ` ${directive}`);
    } else {
      output.appendRight(
        at(node.loc.start.offset),
        `<template ${directive}>\n`,
      );
      output.appendLeft(at(node.loc.end.offset), "\n</template>");
    }
  },
  { include_tests: true },
);
