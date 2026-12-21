// Shared helpers. Every transform parses the source, records edits at AST node
// positions, and leaves all other text alone.
import fs from "node:fs";
import * as babel from "@babel/parser";
import babel_traverse from "@babel/traverse";
import { parse as parse_html } from "@vue/compiler-dom";
import MagicString from "magic-string";

export const ELEMENT = 1;
export const DIRECTIVE = 7;
export const ATTRIBUTE = 6;

export const traverse = babel_traverse.default;

export function find_files(dir, ...extensions) {
  return fs
    .readdirSync(dir, { recursive: true })
    .filter((name) => extensions.some((ext) => name.endsWith(ext)))
    .map((name) => `${dir}/${name}`)
    .sort();
}

export function edit_file(path, edit) {
  const source = fs.readFileSync(path, "utf8");
  const output = new MagicString(source);
  edit(source, output);
  if (output.hasChanged()) {
    fs.writeFileSync(path, output.toString());
    console.log(path);
  }
}

// Returns { start, end } for the content of the root <template>, or null.
export function template_range(source) {
  const open = /^<template[^>]*>/m.exec(source);
  const end = source.lastIndexOf("</template>");
  return open ? { start: open.index + open[0].length, end } : null;
}

// Returns { start, end } for the content of each <script> block. A .ts file is
// treated as one block.
export function script_ranges(path, source) {
  if (!path.endsWith(".vue")) {
    return [{ start: 0, end: source.length }];
  }
  return [...source.matchAll(/^<script[^>]*>([^]*?)^<\/script>/gm)].map((m) => {
    const start = m.index + m[0].indexOf(">") + 1;
    return { start, end: start + m[1].length };
  });
}

// Calls visit(node, parent) for each element. Offsets are relative to `html`.
export function walk_elements(html, visit) {
  const walk = (node, parent) => {
    if (node.type === ELEMENT) {
      visit(node, parent);
    }
    for (const child of node.children ?? []) {
      walk(child, node);
    }
  };
  walk(parse_html(html, { parseMode: "html" }), null);
}

export function parse_script(code) {
  return babel.parse(code, {
    sourceType: "module",
    plugins: ["typescript", "decorators"],
  });
}

// Parses the expression in a directive, which may also be a list of statements.
export function parse_expression(code) {
  try {
    return parse_script(`(${code}\n)`);
  } catch {
    return parse_script(` ${code}`);
  }
}

export function find_directive(element, name, arg) {
  return element.props.find(
    (prop) =>
      prop.type === DIRECTIVE &&
      prop.name === name &&
      (arg === undefined || prop.arg?.content === arg),
  );
}

export function find_attribute(element, name) {
  return element.props.find((p) => p.type === ATTRIBUTE && p.name === name);
}

// The range of an attribute including the whitespace in front of it.
export function with_leading_space(html, { start, end }) {
  let begin = start.offset;
  while (/\s/.test(html[begin - 1])) {
    begin -= 1;
  }
  return [begin, end.offset];
}

export const kebab_case = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();

// Applies a template transform to each .vue file, and optionally to each
// `template: \`...\`` string in the tests.
// visit(node, parent, { html, output, at }) where at(offset) maps an offset in
// `html` to an offset in the file.
export function edit_templates(visit, { include_tests = false } = {}) {
  for (const path of find_files("src", ".vue")) {
    edit_file(path, (source, output) => {
      const range = template_range(source);
      const html = source.slice(range.start, range.end);
      const at = (offset) => range.start + offset;
      walk_elements(html, (node, parent) =>
        visit(node, parent, { path, html, output, at }),
      );
    });
  }
  if (!include_tests) {
    return;
  }
  for (const path of find_files("tests", ".ts")) {
    edit_file(path, (source, output) => {
      for (const match of source.matchAll(/template:\s*`([^`]*)`/g)) {
        const start = match.index + match[0].indexOf("`") + 1;
        const at = (offset) => start + offset;
        walk_elements(match[1], (node, parent) =>
          visit(node, parent, { path, html: match[1], output, at }),
        );
      }
    });
  }
}

export function report(path, node, message) {
  console.error(`NEEDS REVIEW ${path} <${node.tag}>: ${message}`);
}
