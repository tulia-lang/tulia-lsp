#!/usr/bin/env node
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const vsctm = require("vscode-textmate");
const oniguruma = require("vscode-oniguruma");

const __dirname = dirname(fileURLToPath(import.meta.url));
const extRoot = resolve(__dirname, "..");

const wasmBin = readFileSync(
  require.resolve("vscode-oniguruma/release/onig.wasm")
).buffer;

await oniguruma.loadWASM(wasmBin);

const tuliaGrammarRaw = readFileSync(
  resolve(extRoot, "syntaxes/tulia.tmLanguage.json"),
  "utf8"
);
const mdInjectionRaw = readFileSync(
  resolve(extRoot, "syntaxes/tulia-markdown-injection.tmLanguage.json"),
  "utf8"
);

// Minimal host markdown grammar so we can test the injection selector end-to-end.
const minimalMarkdownGrammar = JSON.stringify({
  scopeName: "text.html.markdown",
  patterns: [{ match: ".+", name: "markup.raw.markdown" }]
});

const registry = new vsctm.Registry({
  onigLib: Promise.resolve({
    createOnigScanner: (sources) => new oniguruma.OnigScanner(sources),
    createOnigString: (str) => new oniguruma.OnigString(str)
  }),
  getInjections: (scopeName) => {
    if (scopeName === "text.html.markdown") {
      return ["markdown.tulia.codeblock"];
    }
    return undefined;
  },
  loadGrammar: async (scopeName) => {
    if (scopeName === "source.tulia") {
      return vsctm.parseRawGrammar(tuliaGrammarRaw, "tulia.tmLanguage.json");
    }
    if (scopeName === "markdown.tulia.codeblock") {
      return vsctm.parseRawGrammar(
        mdInjectionRaw,
        "tulia-markdown-injection.tmLanguage.json"
      );
    }
    if (scopeName === "text.html.markdown") {
      return vsctm.parseRawGrammar(
        minimalMarkdownGrammar,
        "markdown.tmLanguage.json"
      );
    }
    return null;
  }
});

function tokenizeLines(grammar, text) {
  let ruleStack = vsctm.INITIAL;
  const lines = text.split(/\r?\n/);
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const r = grammar.tokenizeLine(line, ruleStack);
    ruleStack = r.ruleStack;
    result.push({
      lineNo: i + 1,
      line,
      tokens: r.tokens.map((t) => ({
        text: line.slice(t.startIndex, t.endIndex),
        scopes: t.scopes
      }))
    });
  }
  return { lines: result, finalStack: ruleStack };
}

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
  resolve(__dirname, "fixtures/edge_cases.tul"),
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
  resolve(__dirname, "fixtures/markdown_sample.md"),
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

// 3. Optional std/ smoke test when TULIA_REPO or --tulia-dir is provided
const argIdx = process.argv.indexOf("--tulia-dir");
const tuliaRepo =
  argIdx !== -1 ? process.argv[argIdx + 1] : process.env.TULIA_REPO;

function walkTulFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkTulFiles(full, out);
    else if (entry.endsWith(".tul")) out.push(full);
  }
  return out;
}

if (tuliaRepo && existsSync(join(tuliaRepo, "std"))) {
  const stdFiles = walkTulFiles(join(tuliaRepo, "std"));
  const badEndScopes = [
    "comment.block.tulia",
    "comment.block.documentation.tulia",
    "string.quoted.double.tulia",
    "string.quoted.double.raw.tulia",
    "string.quoted.double.byte.tulia",
    "string.interpolated.tulia",
    "meta.interpolation.tulia"
  ];
  for (const file of stdFiles) {
    const content = readFileSync(file, "utf8");
    const res = tokenizeLines(tuliaGrammar, content + "\n// eof-probe");
    const probeLine = res.lines[res.lines.length - 1];
    const probeTok = probeLine.tokens[0];
    for (const bad of badEndScopes) {
      assert.ok(
        !probeTok.scopes.includes(bad),
        `Unclosed scope "${bad}" at EOF in ${file}. Scopes: ${probeTok.scopes.join(", ")}`
      );
    }
  }
  console.log(`PASS: smoke-tokenized ${stdFiles.length} std/*.tul files with 0 unclosed scopes`);
} else {
  console.log("INFO: set TULIA_REPO=<path> to run std/ smoke tokenization");
}
