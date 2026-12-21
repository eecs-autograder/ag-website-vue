// Adds :key="index" to v-for loops without a key. This is how Vue already
// treats them, so nothing changes at run time.
import { edit_templates, find_directive } from "./lib.mjs";

edit_templates((node, parent, { output, at }) => {
  const v_for = find_directive(node, "for");
  if (!v_for || find_directive(node, "bind", "key")) {
    return;
  }
  const { value, key, index } = v_for.forParseResult;
  const last = index ?? key;
  if (!last) {
    const { start, end, source } = value.loc;
    output.update(at(start.offset), at(end.offset), `(${source}, index)`);
  }
  const name = last?.content ?? "index";
  output.appendLeft(at(v_for.loc.end.offset), ` :key="${name}"`);
});
