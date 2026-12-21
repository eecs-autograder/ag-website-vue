// Usage: eslint_suggestions.mjs <rule> <index of the suggestion to apply>
// Applies the change that ESLint suggests for each violation of a rule.
// `eslint --fix` applies fixes, but not suggestions.
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(`${process.cwd()}/package.json`);
const { ESLint } = require("eslint");
const [rule, index] = process.argv.slice(2);

const results = await new ESLint().lintFiles(["src"]);
for (const { filePath, messages } of results) {
  const fixes = messages
    .filter((message) => message.ruleId === rule)
    .map((message) => message.suggestions[Number(index)].fix)
    .sort((a, b) => b.range[0] - a.range[0]);
  if (!fixes.length) {
    continue;
  }
  let source = fs.readFileSync(filePath, "utf8");
  for (const { range, text } of fixes) {
    source = source.slice(0, range[0]) + text + source.slice(range[1]);
  }
  fs.writeFileSync(filePath, source);
}
