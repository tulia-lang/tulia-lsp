# tulia-lsp

Editor support and language tooling for the [Tulia](https://github.com/tulia-lang/Tulia) programming language (`.tul`).

## Layout

- `editors/vscode/` — VS Code / Antigravity IDE extension providing:
  - Data-driven TextMate grammar (`src/tokens.json` + `src/build-grammar.mjs` → `syntaxes/tulia.tmLanguage.json`)
  - Markdown fenced code-block injection (` ```tulia `, ` ```tulia run `, ` ```tulia reject=... `, etc.)
  - Language configuration (comments, brackets, auto-closing pairs, indentation, folding)
  - Code snippets (`snippets/tulia.code-snippets.json`)
  - Warm geometric bird-motif light/dark `.tul` file icons (`icons/tulia-{light,dark}.svg`)
  - JSON Schema for `tulia.toml` manifests (`schemas/tulia.toml.schema.json`)

## Development

```bash
cd editors/vscode
pnpm install
pnpm run build        # Regenerate syntaxes/tulia.tmLanguage.json from src/tokens.json
pnpm test             # Run vscode-textmate token scope assertions
pnpm run sync-check   # Verify grammar coverage against TuliaLexer.g4 (set TULIA_REPO)
pnpm run preview      # Render Shiki dark-plus & light-plus HTML + PNG previews
pnpm run package      # Build tulia-*.vsix
```
