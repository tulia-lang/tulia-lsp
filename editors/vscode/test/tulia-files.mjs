#!/usr/bin/env node
// In no program that Tulia accepts does a comment or a text stay open at the end.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registry, tokenizeLines } from "./lib/grammar.mjs";
import { tuliaFolder, validFiles } from "./lib/tulia.mjs";

const grammar = await registry.loadGrammar("source.tulia");
const files = validFiles(tuliaFolder());
const open = [];
for (const file of files) {
  const { lines } = tokenizeLines(grammar, `${readFileSync(file, "utf8")}\n// end`);
  const scopes = lines.at(-1).tokens[0].scopes;
  // Only the comment itself, or everything behind the mistake would have its colour
  if (scopes[1] !== "comment.line.double-slash.tulia") open.push(`${file}: ${scopes.slice(1).join(" ")}`);
}
assert.deepEqual(open, [], `something stays open at the end of\n${open.join("\n")}`);
console.log(`ok: nothing stays open in ${files.length} files of Tulia`);
