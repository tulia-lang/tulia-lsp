#!/usr/bin/env node
// Snippets and language settings that VS Code would accept in silence, and then not use.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { registry, tokenizeLines } from "./lib/grammar.mjs";

const read = (name) => JSON.parse(readFileSync(resolve(import.meta.dirname, "..", name), "utf8"));

const grammar = await registry.loadGrammar("source.tulia");
const prefixes = new Map();
for (const [name, { prefix, body, description }] of Object.entries(read("snippets/tulia.code-snippets.json"))) {
  assert.ok(prefix && body?.length && description, `snippet "${name}" needs prefix, body and description`);
  assert.ok(!prefixes.has(prefix), `"${name}" and "${prefixes.get(prefix)}" have the same prefix ${prefix}`);
  prefixes.set(prefix, name);

  // `${1:name}` becomes `name`, and `$0`, where the cursor ends, nothing
  let text = [body].flat().join("\n");
  while (/\$\{\d+:[^${}]*\}/.test(text)) text = text.replace(/\$\{\d+:([^${}]*)\}/g, "$1");
  text = text.replace(/\$\d+/g, "");
  assert.ok(!text.includes("$"), `snippet "${name}" has a placeholder that VS Code does not know: ${text}`);
  const end = tokenizeLines(grammar, `${text}\n// end`).lines.at(-1).tokens[0].scopes;
  assert.deepEqual(end.slice(0, 2), ["source.tulia", "comment.line.double-slash.tulia"], `snippet "${name}" leaves something open`);
  for (const [open, close] of ["{}", "()", "[]"]) {
    assert.equal(text.split(open).length, text.split(close).length, `snippet "${name}" has another number of ${open} than of ${close}`);
  }
}
console.log(`ok: ${prefixes.size} snippets`);

// VS Code takes a pattern as text, or with flags as { pattern, flags }
const settings = read("language-configuration.json");
const expression = (value) => new RegExp(value.pattern ?? value, value.flags ?? "");
const word = expression(settings.wordPattern);
for (const text of ["value", "after_x2", "_", "größe", "名前"]) {
  assert.equal(word.exec(`(${text})`)?.[0], text, `wordPattern does not take ${text} as one word`);
}
expression(settings.folding.markers.start);
expression(settings.folding.markers.end);
const indent = Object.fromEntries(Object.entries(settings.indentationRules).map(([key, value]) => [key, expression(value)]));
assert.match("fun main() {", indent.increaseIndentPattern);
assert.doesNotMatch("const a = b;", indent.increaseIndentPattern);
assert.match("    } else {", indent.decreaseIndentPattern);
for (const { beforeText, afterText } of settings.onEnterRules) {
  expression(beforeText);
  if (afterText) expression(afterText);
}
console.log("ok: patterns of the language settings");
