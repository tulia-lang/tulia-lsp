# Contributing

Thank you for helping. The [general rules](https://github.com/tulia-lang/.github/blob/main/CONTRIBUTING.md) hold for every repository of Tulia, also about AI tools. This page has what is special here.

## Set up

You need Git, `unzip`, and [mise](https://mise.jdx.dev/getting-started.html), which fetches everything else in the right version:

```bash
git clone https://github.com/tulia-lang/tulia-lsp.git
cd tulia-lsp
mise trust && mise trust editors/vscode && mise install
mise run ci
```

`mise run ci` takes about a minute and is what GitHub runs, too.

## Change the extension

The extension is in `editors/vscode`, and the commands below are for that folder.

| You want to change | Look in |
| --- | --- |
| Words and operators | `src/tokens.json`, then `pnpm run build` |
| How text, comments and constructs are recognised | `src/build-grammar.mjs`, then `pnpm run build` |
| Snippets | `snippets/` |
| Brackets, indentation, what is one word | `language-configuration.json` |
| What the schema says about `tulia.toml` | `schemas/tulia.toml.schema.json` |
| The version of Tulia that all this is for | `TULIA_VERSION`, at the top of the repository |

- **Never edit `syntaxes/tulia.tmLanguage.json`.** It is generated.
- **The schema of `tulia.toml` is read from `main` on GitHub**, not from the installed extension. So a change of it reaches everybody at once, and must still accept what the last release of Tulia accepts.
- **Scopes have tests** in `test/tokens.mjs`. `test/fixtures/showcase.scopes.txt` lists all of one example. When it changes on purpose, run `pnpm test --update` and read the difference.
- `pnpm run preview` makes pictures in a dark and a light theme, in `test/out/`. It needs a browser: `pnpm exec playwright install chromium`.
- To try your change, run `mise run check:extension` and install `build/tulia.vsix` with "Install from VSIX" in the editor. Pull requests have that file below their checks on GitHub.

`mise run check:tulia` downloads the version of Tulia in `TULIA_VERSION`. With `TULIA_REPO=<folder>` it takes your own checkout, and with `TULIA_VERSION=main` the newest state.

## A new version of Tulia

1. Put its tag into `TULIA_VERSION` and run `mise run check:tulia`. It names new and old words, and settings of `tulia.toml` that the schema does not know.
2. Compare `docs/Tulia.g4` and `docs/TuliaLexer.g4` with those of the version before, for new syntax without a new word.
3. Raise the version in `editors/vscode/package.json`. The first two numbers are those of Tulia, and the last one is our own: 0.2.3 is for Tulia 0.2.
