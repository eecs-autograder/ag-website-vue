// Vue Test Utils 1 -> 2, for calls with a one-to-one replacement:
//   propsData                      -> props
//   mocks, stubs, provide          -> global: { ... }
//   destroy()                      -> unmount()
//   setChecked(), setSelected()    -> setValue()
//   findAll().wrappers             -> findAll()
//   wrapper.setData(data)          -> set_data(wrapper, data)  (tests/utils.ts)
//   findComponent({ ref }) for refs on HTML elements -> find({ ref })
//   the component v-model prop and event names
import fs from "node:fs";
import { isHTMLTag } from "@vue/shared";
import {
  edit_file,
  find_attribute,
  find_files,
  parse_script,
  template_range,
  traverse,
  walk_elements,
} from "./lib.mjs";

const MOUNT = [
  "managed_mount",
  "managed_shallow_mount",
  "mount",
  "shallowMount",
];
const GLOBAL_OPTIONS = ["mocks", "stubs", "provide"];
const RENAMED_METHODS = {
  destroy: "unmount",
  setChecked: "setValue",
  setSelected: "setValue",
};

const key_name = (node) => node.key?.name ?? node.key?.value;

// Names of the components that have a v-model, e.g. "ValidatedInput".
const model_components = new Set(
  find_files("src", ".vue")
    .filter((path) =>
      fs.readFileSync(path, "utf8").includes("update:modelValue"),
    )
    .map((path) => path.split("/").at(-1).slice(0, -4))
    .map((name) => name.replaceAll("_", "").toLowerCase()),
);

// Ref name -> which kinds of element it is used on.
function collect_refs(html, refs) {
  walk_elements(html, (node) => {
    const ref = find_attribute(node, "ref")?.value?.content;
    if (ref) {
      refs[ref] ??= new Set();
      refs[ref].add(isHTMLTag(node.tag) ? "element" : "component");
    }
  });
}
const src_refs = {};
for (const path of find_files("src", ".vue")) {
  const source = fs.readFileSync(path, "utf8");
  const { start, end } = template_range(source);
  collect_refs(source.slice(start, end), src_refs);
}

for (const path of find_files("tests", ".ts")) {
  if (path.startsWith("tests/e2e")) {
    continue;
  }
  edit_file(path, (source, output) => {
    const text = (node) => source.slice(node.start, node.end);
    const replace = (node, code) => output.update(node.start, node.end, code);
    const quoted = (node, value) =>
      replace(node, `${source[node.start]}${value}${source[node.start]}`);
    const is_input = (node) =>
      node?.type === "StringLiteral" && node.value === "input";
    const rename_value_prop = (object) => {
      for (const prop of object.properties ?? []) {
        if (key_name(prop) === "value") {
          if (prop.shorthand) {
            output.appendLeft(prop.start, "modelValue: ");
          } else {
            replace(prop.key, "modelValue");
          }
        }
      }
    };
    const local_refs = {};
    for (const [, html] of source.matchAll(/template:\s*`([^`]*)`/g)) {
      collect_refs(html, local_refs);
    }

    function convert_mount_options(component, options) {
      const in_global = options.properties.filter((prop) =>
        GLOBAL_OPTIONS.includes(key_name(prop)),
      );
      if (in_global.length) {
        for (const prop of in_global) {
          if (
            in_global.length > 1 &&
            options.properties.indexOf(in_global.at(-1)) -
              options.properties.indexOf(in_global[0]) !==
              in_global.length - 1
          ) {
            throw Error(`${path}: ${text(prop)} is not next to the others`);
          }
        }
        output.appendLeft(in_global[0].start, "global: { ");
        output.appendRight(in_global.at(-1).end, " }");
      }
      for (const prop of options.properties) {
        if (key_name(prop) === "propsData") {
          replace(prop.key, "props");
          if (model_components.has(component.name?.toLowerCase())) {
            rename_value_prop(prop.value);
          }
        }
      }
    }

    traverse(parse_script(source), {
      CallExpression({ node }) {
        const { callee, arguments: args } = node;
        if (
          MOUNT.includes(callee.name) &&
          args[1]?.type === "ObjectExpression"
        ) {
          convert_mount_options(args[0], args[1]);
        }
        if (callee.name === "emitted" && is_input(args[1])) {
          quoted(args[1], "update:modelValue");
        }
        if (callee.type !== "MemberExpression") {
          return;
        }
        const method = callee.property.name;
        if (Object.hasOwn(RENAMED_METHODS, method)) {
          replace(callee.property, RENAMED_METHODS[method]);
        } else if (method === "setData") {
          output.appendLeft(callee.object.start, "set_data(");
          output.update(callee.object.end, args[0].start, ", ");
        } else if (["$emit", "emitted"].includes(method) && is_input(args[0])) {
          quoted(args[0], "update:modelValue");
        } else if (method === "setProps") {
          rename_value_prop(args[0]);
        } else if (
          method === "findComponent" &&
          key_name(args[0]?.properties?.[0] ?? {}) === "ref"
        ) {
          const ref = args[0].properties[0].value.value;
          const kinds = [...(local_refs[ref] ?? src_refs[ref] ?? [])];
          if (kinds.length !== 1) {
            console.error(
              `NEEDS REVIEW ${path}:${node.loc.start.line} ref "${ref}": ${kinds}`,
            );
          } else if (kinds[0] === "element") {
            replace(callee.property, "find");
          }
        }
      },
      "MemberExpression|OptionalMemberExpression"({ node }) {
        if (node.property.name === "wrappers") {
          output.remove(node.object.end, node.end);
        }
        if (
          node.property.name === "input" &&
          /emitted\(\)!?$/.test(text(node.object))
        ) {
          output.update(node.object.end, node.end, "['update:modelValue']");
        }
      },
    });
  });
}
