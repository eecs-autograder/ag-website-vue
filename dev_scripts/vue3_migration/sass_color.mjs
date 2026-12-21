// darken(c, x), lighten(c, x), etc. -> color.adjust(c, $channel: x)
// See https://sass-lang.com/documentation/breaking-changes/color-functions/
import scss from "postcss-scss";
import value_parser from "postcss-value-parser";
import { edit_file, find_files } from "./lib.mjs";

const ADJUST = {
  lighten: ["lightness", ""],
  darken: ["lightness", "-"],
  saturate: ["saturation", ""],
  desaturate: ["saturation", "-"],
  opacify: ["alpha", ""],
  transparentize: ["alpha", "-"],
};

function convert(css, start, output) {
  let changed = false;

  function convert_value(value, value_start) {
    value_parser(value).walk((node) => {
      if (node.type !== "function" || !Object.hasOwn(ADJUST, node.value)) {
        return;
      }
      changed = true;
      const [channel, sign] = ADJUST[node.value];
      const from = value_start + node.sourceIndex;
      output.update(from, from + node.value.length, "color.adjust");
      const comma = node.nodes.findLastIndex((n) => n.type === "div");
      const amount = node.nodes[comma + 1];
      const amount_start = value_start + amount.sourceIndex;
      output.appendLeft(amount_start, `$${channel}: ${sign}`);
      if (channel !== "alpha" && /^\d+$/.test(amount.value)) {
        output.appendLeft(amount_start + amount.value.length, "%");
      }
    });
  }

  scss.parse(css).walk((node) => {
    const value = node.value ?? node.params;
    if (value) {
      const offset = css.indexOf(value, node.source.start.offset);
      convert_value(value, start + offset);
    }
  });
  if (changed) {
    output.appendLeft(start, '@use "sass:color";\n');
  }
}

for (const path of find_files("src", ".scss")) {
  edit_file(path, (source, output) => convert(source, 0, output));
}
for (const path of find_files("src", ".vue")) {
  edit_file(path, (source, output) => {
    for (const match of source.matchAll(/^<style[^>]*>\n([^]*?)^<\/style>/gm)) {
      convert(match[1], match.index + match[0].indexOf("\n") + 1, output);
    }
  });
}
