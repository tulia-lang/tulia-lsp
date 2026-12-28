// The checkout of Tulia that the checks compare this repository with.
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** The folder named by TULIA_REPO. Without one a check fails: a skipped check would look like a passed one. */
export function tuliaFolder() {
  const folder = process.env.TULIA_REPO;
  assert.ok(folder, "TULIA_REPO is not set; run this check with `mise run check:tulia`, which fetches Tulia");
  assert.ok(existsSync(join(folder, "docs", "TuliaLexer.g4")), `TULIA_REPO=${folder} is no checkout of Tulia`);
  return folder;
}

/** All `.tul` files that the compiler accepts. `x.reject.tul` and the folder `x.reject` are wrong on purpose. */
export function validFiles(folder) {
  const files = [];
  for (const part of ["std", "tests/lang", "benchmarks/kernels"]) {
    const before = files.length;
    for (const name of readdirSync(join(folder, part), { recursive: true })) {
      if (name.endsWith(".tul") && !/\.reject(\.|\/|\\)/.test(name)) files.push(join(folder, part, name));
    }
    assert.ok(files.length > before, `no .tul files in ${join(folder, part)}`);
  }
  return files;
}

/**
 * The words and operators that TuliaLexer.g4 defines, by the beginning of the rule's name.
 * A rule may have an action behind its text: SYM_GENERIC_L : '![' { openDelim(); } ;
 */
export function lexerTexts(lexer, ...prefixes) {
  const texts = [];
  for (const prefix of prefixes) {
    const rule = new RegExp(`^${prefix}[A-Z0-9_]*\\s*:\\s*'([^']+)'\\s*(?:\\{[^}]*\\}\\s*)?(?:->\\s*\\w+\\s*)?;`, "gm");
    const found = [...lexer.matchAll(rule)].map((match) => match[1]);
    assert.ok(found.length > 0, `TuliaLexer.g4 has no rule ${prefix}...; was it renamed?`);
    texts.push(...found);
  }
  return texts;
}
