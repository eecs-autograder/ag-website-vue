// Applies the automatic fixes of ESLint, like `eslint --fix`. Problems that have
// no automatic fix don't make it fail.
import { createRequire } from "node:module";

const require = createRequire(`${process.cwd()}/package.json`);
const { ESLint } = require("eslint");

await ESLint.outputFixes(await new ESLint({ fix: true }).lintFiles(["src"]));
