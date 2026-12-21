// Class components defined in tests -> defineComponent().
import { edit_file, find_files, parse_script, traverse } from "./lib.mjs";

const HOOKS = ["created", "mounted", "beforeDestroy", "destroyed"];

for (const path of find_files("tests", ".ts")) {
  edit_file(path, (source, output) => {
    const text = (node) => source.slice(node.start, node.end);
    let converted = false;
    const imports = [];

    traverse(parse_script(source), {
      ImportDeclaration: ({ node }) => void imports.push(node),
      ClassDeclaration({ node }) {
        const decorator = node.decorators?.[0].expression;
        if ((decorator?.callee ?? decorator)?.name !== "Component") {
          return;
        }
        converted = true;
        const indentation = (node) =>
          /[ \t]*$/.exec(source.slice(0, node.start))[0];
        const sections = (decorator.arguments?.[0]?.properties ?? []).map(
          (option) => indentation(option) + text(option),
        );
        const data = [];
        const computed = [];
        const hooks = [];
        const methods = [];
        for (const member of node.body.body) {
          if (member.decorators?.length) {
            throw Error(`${path}: decorated members are not supported`);
          }
          const { name } = member.key;
          if (member.type === "ClassProperty") {
            const type = member.typeAnnotation?.typeAnnotation;
            const value = member.value ? text(member.value) : "undefined";
            data.push(`${name}: ${value}${type ? ` as ${text(type)}` : ""}`);
          } else {
            const code = text(member).replace(/^(private|public)\s+/, "");
            if (member.kind === "get") {
              computed.push(code.replace(/^get\s+/, ""));
            } else {
              (HOOKS.includes(name) ? hooks : methods).push(code);
            }
          }
        }
        if (data.length) {
          sections.push(`data() { return {\n${data.join(",\n")}\n}; }`);
        }
        if (computed.length) {
          sections.push(`computed: {\n${computed.join(",\n")}\n}`);
        }
        sections.push(...hooks);
        if (methods.length) {
          sections.push(`methods: {\n${methods.join(",\n")}\n}`);
        }
        output.update(
          node.decorators[0].start,
          node.end,
          `const ${node.id.name} = defineComponent({\n${sections.join(",\n")},\n});`,
        );
      },
    });

    // Import Vue and defineComponent from "vue" only.
    const legacy = imports.filter((node) =>
      /^vue-(class-component|property-decorator)$/.test(node.source.value),
    );
    const vue_import = imports.find((node) => node.source.value === "vue");
    for (const node of legacy) {
      if (node === legacy[0] && !vue_import) {
        const names = converted ? "Vue, { defineComponent }" : "Vue";
        output.update(node.start, node.source.start, `import ${names} from `);
        output.update(node.source.start + 1, node.source.end - 1, "vue");
      } else {
        output.remove(node.start, node.end + 1);
      }
    }
    const imported = vue_import?.specifiers.map((s) => s.local.name) ?? [];
    if (converted && vue_import && !imported.includes("defineComponent")) {
      const last = vue_import.specifiers.at(-1);
      output.appendLeft(
        last.end,
        last.type === "ImportSpecifier"
          ? ", defineComponent"
          : ", { defineComponent }",
      );
    }
  });
}
