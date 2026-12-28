#!/usr/bin/env node
// Tokens of the fixtures get the scopes that colour themes know.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { registry, tokenizeLines } from "./lib/grammar.mjs";

function findToken(tokenizedLine, needle) {
  const tok =
    tokenizedLine.tokens.find((t) => t.text === needle) ??
    tokenizedLine.tokens.find((t) => t.text.trim() === needle) ??
    tokenizedLine.tokens.find((t) => t.text.includes(needle));
  assert.ok(
    tok,
    `Expected token "${needle}" on line ${tokenizedLine.lineNo}: ${tokenizedLine.line}\nGot: ${JSON.stringify(
      tokenizedLine.tokens.map((t) => [t.text, t.scopes])
    )}`
  );
  return tok;
}

function assertHasScope(tokenizedLine, needle, expectedScope) {
  const tok = findToken(tokenizedLine, needle);
  assert.ok(
    tok.scopes.some((s) => s === expectedScope || s.startsWith(expectedScope + ".")),
    `Token "${needle}" on line ${tokenizedLine.lineNo} missing scope "${expectedScope}". Got: ${tok.scopes.join(", ")}`
  );
}

function assertLacksScope(tokenizedLine, needle, forbiddenScope) {
  const tok = findToken(tokenizedLine, needle);
  assert.ok(
    !tok.scopes.some((s) => s === forbiddenScope || s.startsWith(forbiddenScope + ".")),
    `Token "${needle}" on line ${tokenizedLine.lineNo} unexpectedly had scope "${forbiddenScope}". Got: ${tok.scopes.join(", ")}`
  );
}

const tuliaGrammar = await registry.loadGrammar("source.tulia");
assert.ok(tuliaGrammar, "Failed to load source.tulia grammar");

// 1. Edge cases fixture assertions
const edgeText = readFileSync(
  resolve(import.meta.dirname, "fixtures/edge_cases.tul"),
  "utf8"
);
const edge = tokenizeLines(tuliaGrammar, edgeText);
const byLine = (sub) => {
  const found = edge.lines.find((l) => l.line.includes(sub));
  assert.ok(found, `Could not find line containing: ${sub}`);
  return found;
};

// Nested block comment closes cleanly, `const` afterwards is NOT a comment
assertHasScope(byLine("still_outer"), "still_outer", "comment.block.tulia");
assertHasScope(byLine("still_outer"), "const", "keyword.declaration.tulia");
assertLacksScope(byLine("still_outer"), "const", "comment.block.tulia");

// Numeric literals & ranges & tuple indexing
assertHasScope(byLine("0xDEAD_BEEF"), "0xDEAD_BEEF", "constant.numeric.integer.hexadecimal.tulia");
assertHasScope(byLine("0b1010_0101"), "0b1010_0101", "constant.numeric.integer.binary.tulia");
assertHasScope(byLine("0o755"), "0o755", "constant.numeric.integer.octal.tulia");
assertHasScope(byLine("0z1A9z"), "0z1A9z", "constant.numeric.integer.base62.tulia");
assertHasScope(byLine("1_000.25e-3"), "1_000.25e-3", "constant.numeric.float.tulia");
assertHasScope(byLine("0..10"), "0", "constant.numeric.integer.decimal.tulia");
assertHasScope(byLine("0..10"), "..", "keyword.operator.range.tulia");
assertHasScope(byLine("0..10"), "10", "constant.numeric.integer.decimal.tulia");
assertHasScope(byLine("t.0.1"), "0", "constant.numeric.integer.tuple-index.tulia");
assertHasScope(byLine("t.0.1"), "1", "constant.numeric.integer.tuple-index.tulia");
assertLacksScope(byLine("t.0.1"), "0", "constant.numeric.float.tulia");

// Arbitrary-width integer types
assertHasScope(byLine("i192"), "i192", "storage.type.numeric.tulia");
assertHasScope(byLine("u256"), "u256", "storage.type.numeric.tulia");

// Raw string with ##
assertHasScope(byLine('r##"'), '##"', "punctuation.definition.string.begin.tulia");
assertHasScope(byLine('r##"'), '"##', "punctuation.definition.string.end.tulia");

// Nested format string with {{ escape, format spec :04x, and .{ x: 1 } struct literal
const fstrLine = byLine("const fstr =");
assertHasScope(fstrLine, "{{", "constant.character.escape.brace.tulia");
assertHasScope(fstrLine, ":04x", "constant.other.placeholder.tulia");
assertHasScope(fstrLine, "Point", "entity.name.type.tulia");
assertHasScope(fstrLine, ";", "punctuation.semi.tulia");
assertLacksScope(fstrLine, ";", "string.interpolated.tulia");

// Postfix .&mut
assertHasScope(byLine(".&mut"), ".&", "keyword.operator.borrow.tulia");
assertHasScope(byLine(".&mut"), "mut", "storage.modifier.tulia");

// Directive @[coroutines(any)]
assertHasScope(byLine("@[coroutines(any)]"), "coroutines", "entity.other.attribute-name.tulia");
assertHasScope(byLine("@[coroutines(any)]"), "any", "entity.other.attribute-name.tulia");

// Contextual keywords as variable names vs keywords
assertLacksScope(byLine("const select = 1"), "select", "keyword.control.tulia");
assertLacksScope(byLine("const after = 2"), "after", "keyword.control.tulia");
assertLacksScope(byLine("const extern = 3"), "extern", "keyword.other.extern.tulia");
assertHasScope(byLine("select {"), "select", "keyword.control.tulia");
assertHasScope(byLine("after 100 {"), "after", "keyword.control.tulia");

console.log("PASS: edge_cases.tul assertions");

// 2. Markdown injection assertions
const mdGrammar = await registry.loadGrammar("text.html.markdown");
assert.ok(mdGrammar, "Failed to load text.html.markdown grammar");
const mdText = readFileSync(
  resolve(import.meta.dirname, "fixtures/markdown_sample.md"),
  "utf8"
);
const md = tokenizeLines(mdGrammar, mdText);
const mdLine = (sub) => {
  const found = md.lines.find((l) => l.line.includes(sub));
  assert.ok(found, `Could not find markdown line containing: ${sub}`);
  return found;
};
assertHasScope(mdLine("pub fun main"), "pub", "storage.modifier.tulia");
assertHasScope(mdLine("pub fun main"), "main", "entity.name.function.tulia");
assertHasScope(mdLine("const x: u256"), "u256", "storage.type.numeric.tulia");
assertHasScope(mdLine("const bad = ;"), "const", "keyword.declaration.tulia");

console.log("PASS: markdown_sample.md injection assertions");

// 3. All scopes of the showcase, so that a review shows each change
const showcase = tokenizeLines(tuliaGrammar, readFileSync(resolve(import.meta.dirname, "fixtures/showcase.tul"), "utf8"));
const listing = showcase.lines
  .map(({ line, tokens }) =>
    [line, ...tokens.map(({ text, scopes }) => `    ${JSON.stringify(text)}  ${scopes.slice(1).join(" ")}`.trimEnd())].join("\n")
  )
  .join("\n");
const stored = resolve(import.meta.dirname, "fixtures/showcase.scopes.txt");
if (process.argv.includes("--update")) {
  writeFileSync(stored, listing + "\n");
  console.log("Wrote fixtures/showcase.scopes.txt; read its difference before you commit it");
} else {
  assert.equal(listing + "\n", readFileSync(stored, "utf8"), "other scopes than in fixtures/showcase.scopes.txt; if that is right, run `pnpm test --update`");
  console.log("PASS: showcase.tul has the stored scopes");
}
