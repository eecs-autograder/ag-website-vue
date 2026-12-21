// Component v-model: `value` + `input` -> `modelValue` + `update:modelValue`.
// Applies to components in src/ that have a `value` prop and emit "input" (or
// the event named in their `model` option), and to every use of them.
import fs from "node:fs";
import node_path from "node:path";
import {
  ATTRIBUTE,
  DIRECTIVE,
  edit_file,
  find_files,
  kebab_case,
  parse_expression,
  parse_script,
  script_ranges,
  template_range,
  traverse,
  walk_elements,
} from "./lib.mjs";

const PROP = "modelValue";
const EVENT = "update:modelValue";
const files = find_files("src", ".vue");

const key_name = (node) => node.key?.name ?? node.key?.value;

// Calls visit(kind, node, event) for each place that declares or uses the prop
// or the event in a script.
function visit_model_code(ast, event, visit) {
  const is_event = (node) =>
    node?.type === "StringLiteral" && node.value === event;
  const in_props = (path) =>
    path.findParent(
      (p) =>
        (p.isObjectProperty() && key_name(p.node) === "props") ||
        (p.isCallExpression() &&
          ["defineProps", "withDefaults"].includes(p.node.callee.name)) ||
        (p.isTSTypeAliasDeclaration() && /props/i.test(p.node.id.name)),
    );
  // Only direct members of the props object, not e.g. a prop's own type.
  const is_top_level = (path) => {
    const owner = path.parentPath.parentPath;
    return (
      (owner.isObjectProperty() && key_name(owner.node) === "props") ||
      owner.isCallExpression() ||
      owner.isTSTypeAliasDeclaration() ||
      owner.isTSTypeParameterInstantiation()
    );
  };
  traverse(ast, {
    MemberExpression({ node }) {
      if (node.object.name === "props" && node.property.name === "value") {
        visit("prop", node.property);
      }
    },
    "ObjectProperty|TSPropertySignature"(path) {
      const name = key_name(path.node);
      if (name === "value" && in_props(path) && is_top_level(path)) {
        visit("prop", path.node.key);
      }
      if (
        name === event &&
        path.findParent((p) => p.node.callee?.name === "defineEmits")
      ) {
        visit("event", path.node.key);
      }
    },
    CallExpression({ node }) {
      if (
        ["emit", "$emit"].includes(node.callee.name) &&
        is_event(node.arguments[0])
      ) {
        visit("event", node.arguments[0]);
      }
    },
    ArrayExpression(path) {
      const { parent } = path;
      if (
        key_name(parent) === "emits" ||
        parent.callee?.name === "defineEmits"
      ) {
        path.node.elements.filter(is_event).forEach((n) => visit("event", n));
      }
    },
    TSLiteralType({ node }) {
      if (is_event(node.literal)) {
        visit("event", node.literal);
      }
    },
  });
}

// Path -> event name, for each component with a v-model.
const model_components = new Map();
for (const path of files) {
  const source = fs.readFileSync(path, "utf8");
  const model = /model: \{ prop: "value", event: "(\w+)" \}/.exec(source);
  const event = model?.[1] ?? "input";
  const found = new Set();
  for (const { start, end } of script_ranges(path, source)) {
    visit_model_code(parse_script(source.slice(start, end)), event, (kind) =>
      found.add(kind),
    );
  }
  const template = template_range(source);
  if (
    new RegExp(`\\$emit\\(\\s*['"]${event}['"]`).test(
      source.slice(template.start, template.end),
    )
  ) {
    found.add("event");
  }
  if (found.has("prop") && found.has("event")) {
    model_components.set(path, event);
  }
}

// Tag name -> path of the imported component.
function imported_components(path, source) {
  const result = new Map();
  const add = (name, target) => {
    result.set(name, target);
    result.set(kebab_case(name), target);
  };
  for (const { start, end } of script_ranges(path, source)) {
    const ast = parse_script(source.slice(start, end));
    traverse(ast, {
      ImportDefaultSpecifier({ node, parent }) {
        const from = parent.source.value;
        if (from.endsWith(".vue")) {
          add(
            node.local.name,
            from.startsWith("@/")
              ? `src/${from.slice(2)}`
              : node_path.join(node_path.dirname(path), from),
          );
        }
      },
    });
    traverse(ast, {
      ObjectProperty({ node }) {
        if (result.has(node.value.name)) {
          add(key_name(node), result.get(node.value.name));
        }
      },
    });
  }
  return result;
}

const quote_event = (source, node) => {
  const quote = source[node.start];
  return /['"]/.test(quote) ? `${quote}${EVENT}${quote}` : `"${EVENT}"`;
};

for (const path of files) {
  edit_file(path, (source, output) => {
    const own_event = model_components.get(path);
    if (own_event) {
      for (const { start, end } of script_ranges(path, source)) {
        const code = source.slice(start, end);
        visit_model_code(parse_script(code), own_event, (kind, node) => {
          const text = kind === "prop" ? PROP : quote_event(code, node);
          output.update(start + node.start, start + node.end, text);
        });
      }
    }

    const components = imported_components(path, source);
    const template = template_range(source);
    const html = source.slice(template.start, template.end);
    const update = (loc, text) =>
      output.update(
        template.start + loc.start.offset,
        template.start + loc.end.offset,
        text,
      );
    walk_elements(html, (node) => {
      const event = model_components.get(components.get(node.tag));
      for (const prop of node.props) {
        if (event && prop.type === ATTRIBUTE && prop.name === "value") {
          update(prop.nameLoc, PROP);
        }
        if (prop.type !== DIRECTIVE) {
          continue;
        }
        if (event && prop.name === "bind" && prop.arg?.content === "value") {
          update(prop.arg.loc, PROP);
        }
        if (event && prop.name === "on" && prop.arg?.content === event) {
          update(prop.arg.loc, EVENT);
        }
        if (own_event && prop.exp && prop.name !== "for") {
          const code = prop.exp.loc.source;
          const base = template.start + prop.exp.loc.start.offset - 1;
          visit_model_code(parse_expression(code), own_event, (kind, node) => {
            if (kind === "event") {
              const text = quote_event(` ${code}`, node);
              output.update(base + node.start, base + node.end, text);
            }
          });
        }
      }
    });
  });
}
console.log(
  `\nComponents with v-model:\n${[...model_components.keys()].join("\n")}`,
);
