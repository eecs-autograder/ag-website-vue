// Replaces a <template> that has no directive with its children. Vue 2 renders
// only the children, but Vue 3 creates a real, invisible <template> element.
import { DIRECTIVE, edit_templates } from "./lib.mjs";

const MEANINGFUL = ["if", "else-if", "else", "for", "slot"];

edit_templates((node, parent, { output, at }) => {
  if (
    node.tag === "template" &&
    !node.props.some((p) => p.type === DIRECTIVE && MEANINGFUL.includes(p.name))
  ) {
    const { children, loc } = node;
    output.remove(at(loc.start.offset), at(children[0].loc.start.offset));
    output.remove(at(children.at(-1).loc.end.offset), at(loc.end.offset));
  }
});
