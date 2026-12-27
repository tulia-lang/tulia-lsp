#!/usr/bin/env node
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const extRoot = resolve(__dirname, "..");

const argIdx = process.argv.indexOf("--tulia-dir");
const tuliaRepo =
  argIdx !== -1 ? process.argv[argIdx + 1] : process.env.TULIA_REPO;

if (!tuliaRepo) {
  console.log("SKIP: set TULIA_REPO=<path> or pass --tulia-dir <path> to verify sync with TuliaLexer.g4");
  process.exit(0);
}

const lexerPath = join(tuliaRepo, "docs", "TuliaLexer.g4");
assert.ok(existsSync(lexerPath), `TuliaLexer.g4 not found at ${lexerPath}`);

const lexerText = readFileSync(lexerPath, "utf8");
const tokens = JSON.parse(
  readFileSync(resolve(extRoot, "src/tokens.json"), "utf8")
);

const extractLiterals = (prefix) => {
  const re = new RegExp(`^${prefix}[A-Z0-9_]+\\s*:\\s*'([^']+)'\\s*;`, "gm");
  const out = [];
  let m;
  while ((m = re.exec(lexerText)) !== null) {
    out.push(m[1]);
  }
  return out;
};

const lexerKeywords = extractLiterals("KW_");
const lexerContextual = extractLiterals("CTX_");
const lexerOps = [
  ...extractLiterals("OP_"),
  ...extractLiterals("ASSIGN"),
  ...extractLiterals("SYM_ARROW"),
  ...extractLiterals("SYM_FAT_ARROW")
].filter((op) => op !== "."); // `.` is punctuation.accessor

const allGrammarKeywords = new Set(Object.values(tokens.keywords).flat());
const allGrammarContextual = new Set(tokens.contextualKeywords.lexerContextual);
const allGrammarOps = new Set(Object.values(tokens.operators).flat());

const missingKw = lexerKeywords.filter((k) => !allGrammarKeywords.has(k));
const extraKw = [...allGrammarKeywords].filter((k) => !lexerKeywords.includes(k));
const missingCtx = lexerContextual.filter((k) => !allGrammarContextual.has(k));
const missingOps = lexerOps.filter((op) => !allGrammarOps.has(op));

assert.deepEqual(missingKw, [], `Reserved keywords missing from tokens.json: ${missingKw.join(", ")}`);
assert.deepEqual(extraKw, [], `Extra reserved keywords not in TuliaLexer.g4: ${extraKw.join(", ")}`);
assert.deepEqual(missingCtx, [], `Contextual keywords missing from tokens.json: ${missingCtx.join(", ")}`);
assert.deepEqual(missingOps, [], `Operators missing from tokens.json: ${missingOps.join(", ")}`);

console.log(
  `PASS: TuliaLexer.g4 sync check (${lexerKeywords.length} reserved keywords, ${lexerContextual.length} contextual keywords, ${lexerOps.length} operators)`
);
