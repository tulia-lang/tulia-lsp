#!/usr/bin/env node
// The extension that people install has exactly these files.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createVSIX } from "@vscode/vsce";

const root = resolve(import.meta.dirname, "..");
const build = join(root, "build");
mkdirSync(build, { recursive: true });
const vsix = join(build, "tulia.vsix");
await createVSIX({ cwd: root, packagePath: vsix, dependencies: false });

const files = execFileSync("unzip", ["-Z1", vsix], { encoding: "utf8" })
  .trim()
  .split("\n")
  .filter((name) => name.startsWith("extension/"))
  .map((name) => name.slice("extension/".length))
  .sort();
assert.deepEqual(files, [
  "LICENSE.txt",
  "icons/tulia-dark.svg",
  "icons/tulia-icon.png",
  "icons/tulia-light.svg",
  "language-configuration.json",
  "package.json",
  "schemas/tulia.toml.schema.json",
  "snippets/tulia.code-snippets.json",
  "syntaxes/tulia-markdown-injection.tmLanguage.json",
  "syntaxes/tulia.tmLanguage.json"
]);
console.log(`ok: ${files.length} files in ${vsix}`);
