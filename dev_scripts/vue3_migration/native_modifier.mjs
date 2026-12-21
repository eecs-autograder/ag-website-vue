// @event.native -> @event. In Vue 3, listeners for events that a component
// doesn't declare are attached to its root element.
import { DIRECTIVE, edit_templates } from "./lib.mjs";

edit_templates((node, parent, { output, at }) => {
  for (const prop of node.props) {
    if (prop.type === DIRECTIVE && prop.name === "on") {
      const native = prop.modifiers.find((m) => m.content === "native");
      if (native) {
        output.remove(
          at(native.loc.start.offset) - 1,
          at(native.loc.end.offset),
        );
      }
    }
  }
});
