// Reads text with the grammar as VS Code does, with its own library.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const vsctm = require("vscode-textmate");
const oniguruma = require("vscode-oniguruma");

const extRoot = resolve(import.meta.dirname, "..", "..");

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

/** The grammars of the extension, read as VS Code reads them. */
export const registry = new vsctm.Registry({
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

/** The tokens of each line with their scopes, and the state in which the text ends. */
export function tokenizeLines(grammar, text) {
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
