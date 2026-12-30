#!/usr/bin/env node
// The schema of tulia.toml accepts what Tulia accepts, and refuses what it refuses.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import Ajv from "ajv";
import { parse } from "smol-toml";
import { tuliaFolder } from "./lib/tulia.mjs";

const schema = JSON.parse(readFileSync(resolve(import.meta.dirname, "../schemas/tulia.toml.schema.json"), "utf8"));
// `strict` also refuses a misspelled keyword of the schema itself
const validate = new Ajv({ strict: true, allErrors: true }).compile(schema);

// VS Code itself knows no TOML. The extensions that do, such as Even Better TOML, look for
// `tomlValidation`, and only take a whole address, not a file of our package
const { contributes } = JSON.parse(readFileSync(resolve(import.meta.dirname, "../package.json"), "utf8"));
const address = "https://raw.githubusercontent.com/tulia-lang/tulia-lsp/main/editors/vscode/schemas/tulia.toml.schema.json";
assert.deepEqual(contributes.tomlValidation, [{ fileMatch: "tulia.toml", url: address }]);
assert.equal(schema.$id, address, "the schema gives another address than package.json");

function accepts(toml, where) {
  assert.ok(validate(parse(toml)), `${where} is right, but the schema refuses it: ${JSON.stringify(validate.errors)}`);
}

const tulia = tuliaFolder();
const under = (part, ending) =>
  readdirSync(join(tulia, part), { recursive: true })
    .filter((name) => name.endsWith(ending))
    .map((name) => join(tulia, part, name));

const manifests = [...under("tests/lang", "tulia.toml"), ...under("benchmarks/kernels", "tulia.toml")];
assert.ok(manifests.length > 0, "Tulia has no tulia.toml");
for (const file of manifests) accepts(readFileSync(file, "utf8"), file);

// Those have little more than a name. The documentation has the settings, as parts of a file
let examples = 0;
for (const file of under("docs", ".md")) {
  for (const [, block] of readFileSync(file, "utf8").matchAll(/^```toml\n(.*?)^```$/gms)) {
    // tulia.lock is TOML as well
    if (block.includes("[[package]]")) continue;
    accepts(block.includes("[package]") ? block : `[package]\nname = "example"\n${block}`, `an example in ${file}`);
    examples++;
  }
}
assert.ok(examples > 0, "the documentation of Tulia has no example of tulia.toml");

const name = '[package]\nname = "shop"\n';
accepts(
  `${name}tulia = "0.1"
entry = "app/main.tul"
[paths]
roots = ["lib", "vendor"]
[cache]
dir = "build/cache"
limit = "512M"
[build]
target-cpu = "native"
opt-level = 0
trace = "lines"
overflow-checks = true
frame-pointers = false
[profile.bench]
inherits = "release"
opt-level = 3
[dependencies]
acme = "0.4.1"
`,
  "a manifest with every setting"
);

accepts(`${name}tulia = "0.1.2"\n`, "a release with a patch number");

const wrong = {
  "no name": "[package]\n",
  "no package": '[cache]\ndir = "x"\n',
  "an unknown section": `${name}[bild]\n`,
  "`edition`, which Tulia refuses": `${name}edition = "2026"\n`,
  "a version that is no release": `${name}tulia = ">=0.1"\n`,
  "an unknown setting": `${name}[build]\nopt = 1\n`,
  "a level that does not exist": `${name}[build]\nopt-level = 4\n`,
  "a level as text": `${name}[build]\nopt-level = "3"\n`,
  "an unknown kind of trace": `${name}[build]\ntrace = "all"\n`,
  "text in place of true": `${name}[profile.dev]\noverflow-checks = "true"\n`,
  "`inherits` outside of a profile": `${name}[build]\ninherits = "release"\n`,
  "an unknown setting of the cache": `${name}[cache]\nsize = "1G"\n`,
  "an unknown unit": `${name}[cache]\nlimit = "4 apples"\n`,
  "a folder in place of a list": `${name}[paths]\nroots = "lib"\n`,
  "a dependency that is a number": `${name}[dependencies]\nacme = 1\n`
};
for (const [what, toml] of Object.entries(wrong)) {
  assert.ok(!validate(parse(toml)), `the schema accepts ${what}:\n${toml}`);
}
console.log(`ok: ${manifests.length} manifests and ${examples} examples accepted, ${Object.keys(wrong).length} wrong ones refused`);
