# tulia-lsp

Editor support and language tooling for the [Tulia](https://github.com/tulia-lang/Tulia) programming language (`.tul`).

**There is no language server yet.** Today this repository has an extension for VS Code and editors like it: colours, snippets and icons. With [Even Better TOML](https://marketplace.visualstudio.com/items?itemName=tamasfe.even-better-toml) beside it, it also completes and checks `tulia.toml`. Going to a definition, errors while you type, and completion come later, and will be here.

## Layout

- `editors/vscode/` — VS Code / Antigravity IDE extension providing:
  - Data-driven TextMate grammar (`src/tokens.json` + `src/build-grammar.mjs` → `syntaxes/tulia.tmLanguage.json`)
  - Markdown fenced code-block injection (` ```tulia `, ` ```tulia run `, ` ```tulia reject=... `, etc.)
  - Language configuration (comments, brackets, auto-closing pairs, indentation, folding)
  - Code snippets (`snippets/tulia.code-snippets.json`)
  - Warm geometric bird-motif light/dark `.tul` file icons (`icons/tulia-{light,dark}.svg`)
  - JSON Schema for `tulia.toml` manifests (`schemas/tulia.toml.schema.json`)

## Version

The first two numbers of a version are those of the Tulia that it is for. The file `TULIA_VERSION` names the exact state that the checks use.

## Development

```bash
mise trust && mise trust editors/vscode && mise install
mise run ci     # everything that GitHub runs
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains where things are and how to change them.
