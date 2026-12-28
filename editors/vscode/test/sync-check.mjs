#!/usr/bin/env node
// The word lists of the grammar and the language settings fit docs/TuliaLexer.g4 of Tulia.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { lexerTexts, tuliaFolder } from "./lib/tulia.mjs";

const lexer = readFileSync(join(tuliaFolder(), "docs", "TuliaLexer.g4"), "utf8");
const read = (name) => JSON.parse(readFileSync(resolve(import.meta.dirname, "..", name), "utf8"));
const tokens = read("src/tokens.json");

/** Both lists have the same entries, in any order. */
function same(what, ours, theirs) {
  const missing = theirs.filter((text) => !ours.includes(text));
  const old = ours.filter((text) => !theirs.includes(text));
  assert.deepEqual(missing, [], `Tulia has these ${what}, and src/tokens.json does not: ${missing.join("  ")}`);
  assert.deepEqual(old, [], `src/tokens.json has these ${what}, and Tulia does not (any more): ${old.join("  ")}`);
  console.log(`ok: ${theirs.length} ${what} are those of Tulia`);
}

same("keywords", Object.values(tokens.keywords).flat(), lexerTexts(lexer, "KW_"));
same("words with a meaning in some places", tokens.contextualKeywords.lexerContextual, lexerTexts(lexer, "CTX_"));

// A point is punctuation here. The other way round, `.&` is one operator here and two tokens there
const operators = lexerTexts(lexer, "OP_", "ASSIGN", "SYM_ARROW", "SYM_FAT_ARROW").filter((text) => text !== ".");
const postfix = [".&mut", ".&", ".*"];
same("operators", Object.values(tokens.operators).flat().filter((text) => !postfix.includes(text)), operators);

for (const [list, words] of Object.entries(tokens.contextualKeywords)) {
  const unknown = words.filter((word) => !tokens.contextualKeywords.lexerContextual.includes(word));
  assert.deepEqual(unknown, [], `contextualKeywords.${list} has words that lexerContextual does not: ${unknown}`);
}

// Comments and brackets of the language settings
const settings = read("language-configuration.json");
const { lineComment, blockComment } = settings.comments;
const rule = (name) => new RegExp(`^${name}\\s*:\\s*([^;]*)`, "m").exec(lexer)?.[1] ?? "";
assert.ok(rule("LINE_COMMENT").startsWith(`'${lineComment}'`), `Tulia has no line comment ${lineComment}`);
assert.ok(rule("BLOCK_COMMENT").startsWith(`'${blockComment[0]}'`), `Tulia has no block comment ${blockComment[0]}`);
assert.ok(rule("BLOCK_COMMENT").includes(`'${blockComment[1]}'`), `Tulia ends no block comment with ${blockComment[1]}`);
const opening = [...lexer.matchAll(/'([^']+)'\s*\{\s*openDelim\(\);/g)].map((match) => match[1]);
assert.ok(opening.length > 0, "TuliaLexer.g4 marks no brackets with openDelim(); was that renamed?");
assert.deepEqual(settings.brackets.map(([open]) => open).sort(), opening.sort(), "other brackets than in Tulia");
console.log("ok: comments and brackets are those of Tulia");
