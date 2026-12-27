#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const tokens = JSON.parse(readFileSync(resolve(__dirname, "tokens.json"), "utf8"));

const wordGroup = (words) => `\\b(?:${words.join("|")})\\b`;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const opGroup = (ops) => ops.map(escapeRegex).join("|");

// Raw strings from highest # count down to 0 so longest delimiter wins.
const rawStringRules = [];
for (let n = tokens.rawStringMaxHashes; n >= 1; n--) {
  const hashes = "#".repeat(n);
  rawStringRules.push({
    name: "string.quoted.double.raw.tulia",
    begin: `(r)(${hashes}")`,
    beginCaptures: {
      1: { name: "storage.type.string.tulia" },
      2: { name: "punctuation.definition.string.begin.tulia" }
    },
    end: `("${hashes})`,
    endCaptures: {
      1: { name: "punctuation.definition.string.end.tulia" }
    }
  });
}
rawStringRules.push({
  name: "string.quoted.double.raw.tulia",
  begin: `(r)(")`,
  beginCaptures: {
    1: { name: "storage.type.string.tulia" },
    2: { name: "punctuation.definition.string.begin.tulia" }
  },
  end: `"`,
  endCaptures: {
    0: { name: "punctuation.definition.string.end.tulia" }
  }
});

const grammar = {
  $schema: "https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json",
  name: "Tulia",
  scopeName: "source.tulia",
  fileTypes: ["tul"],
  patterns: [
    { include: "#comments" },
    { include: "#directives" },
    { include: "#call-options" },
    { include: "#strings" },
    { include: "#chars" },
    { include: "#declarations" },
    { include: "#contextual-constructs" },
    { include: "#numbers" },
    { include: "#keywords" },
    { include: "#types" },
    { include: "#functions" },
    { include: "#operators" },
    { include: "#punctuation" }
  ],
  repository: {
    comments: {
      patterns: [
        { include: "#doc-comment-line" },
        { include: "#line-comment" },
        { include: "#doc-comment-block" },
        { include: "#block-comment" }
      ]
    },
    "doc-comment-line": {
      name: "comment.line.documentation.tulia",
      begin: "///(?!/)",
      beginCaptures: {
        0: { name: "punctuation.definition.comment.tulia" }
      },
      end: "$",
      patterns: [
        { include: "#doc-comment-contents" }
      ]
    },
    "line-comment": {
      name: "comment.line.double-slash.tulia",
      begin: "//",
      beginCaptures: {
        0: { name: "punctuation.definition.comment.tulia" }
      },
      end: "$"
    },
    "doc-comment-block": {
      name: "comment.block.documentation.tulia",
      begin: "/\\*\\*(?![/*])",
      beginCaptures: {
        0: { name: "punctuation.definition.comment.begin.tulia" }
      },
      end: "\\*/",
      endCaptures: {
        0: { name: "punctuation.definition.comment.end.tulia" }
      },
      patterns: [
        { include: "#block-comment" },
        { include: "#doc-comment-contents" }
      ]
    },
    "block-comment": {
      name: "comment.block.tulia",
      begin: "/\\*",
      beginCaptures: {
        0: { name: "punctuation.definition.comment.begin.tulia" }
      },
      end: "\\*/",
      endCaptures: {
        0: { name: "punctuation.definition.comment.end.tulia" }
      },
      patterns: [
        { include: "#block-comment" }
      ]
    },
    "doc-comment-contents": {
      patterns: [
        {
          name: "storage.type.class.doxygen.tulia",
          match: "@(?:file|brief|param(?:\\[(?:in|out|in,out)\\])?|return|returns|note|warning|see|deprecated|throws)\\b"
        },
        {
          name: "markup.inline.raw.tulia",
          match: "`[^`\\r\\n]+`"
        }
      ]
    },

    directives: {
      name: "meta.attribute.tulia",
      begin: "(@)(\\[)",
      beginCaptures: {
        1: { name: "punctuation.definition.attribute.tulia" },
        2: { name: "punctuation.brackets.attribute.tulia" }
      },
      end: "\\]",
      endCaptures: {
        0: { name: "punctuation.brackets.attribute.tulia" }
      },
      patterns: [
        { include: "#strings" },
        {
          match: "\\b([A-Za-z_][A-Za-z0-9_]*)\\b",
          captures: {
            1: { name: "entity.other.attribute-name.tulia" }
          }
        },
        {
          name: "punctuation.brackets.round.tulia",
          match: "[()]"
        },
        {
          name: "punctuation.separator.comma.tulia",
          match: ","
        }
      ]
    },

    "call-options": {
      name: "meta.call-option.tulia",
      begin: "(@)(\\()",
      beginCaptures: {
        1: { name: "punctuation.definition.call-option.tulia" },
        2: { name: "punctuation.brackets.round.tulia" }
      },
      end: "\\)",
      endCaptures: {
        0: { name: "punctuation.brackets.round.tulia" }
      },
      patterns: [
        {
          match: "\\b(region)\\s*(:)",
          captures: {
            1: { name: "keyword.other.tulia" },
            2: { name: "punctuation.separator.colon.tulia" }
          }
        },
        {
          match: "\\b([A-Za-z_][A-Za-z0-9_]*)\\s*(:)",
          captures: {
            1: { name: "variable.parameter.tulia" },
            2: { name: "punctuation.separator.colon.tulia" }
          }
        },
        { include: "$self" }
      ]
    },

    strings: {
      patterns: [
        { include: "#format-string" },
        ...rawStringRules,
        { include: "#byte-string" },
        { include: "#double-quoted-string" }
      ]
    },
    "escape-sequences": {
      patterns: [
        {
          name: "constant.character.escape.tulia",
          match: "\\\\(?:[\"'\\\\ntr0]|x[0-9a-fA-F]{2}|u\\{[0-9a-fA-F]+\\})"
        },
        {
          name: "invalid.illegal.escape.tulia",
          match: "\\\\."
        }
      ]
    },
    "byte-string": {
      name: "string.quoted.double.byte.tulia",
      begin: '(b)(")',
      beginCaptures: {
        1: { name: "storage.type.string.tulia" },
        2: { name: "punctuation.definition.string.begin.tulia" }
      },
      end: '"',
      endCaptures: {
        0: { name: "punctuation.definition.string.end.tulia" }
      },
      patterns: [
        { include: "#escape-sequences" }
      ]
    },
    "double-quoted-string": {
      name: "string.quoted.double.tulia",
      begin: '"',
      beginCaptures: {
        0: { name: "punctuation.definition.string.begin.tulia" }
      },
      end: '"',
      endCaptures: {
        0: { name: "punctuation.definition.string.end.tulia" }
      },
      patterns: [
        { include: "#escape-sequences" }
      ]
    },
    "format-string": {
      name: "string.interpolated.tulia",
      begin: '(f)(")',
      beginCaptures: {
        1: { name: "storage.type.string.tulia" },
        2: { name: "punctuation.definition.string.begin.tulia" }
      },
      end: '"',
      endCaptures: {
        0: { name: "punctuation.definition.string.end.tulia" }
      },
      patterns: [
        {
          name: "constant.character.escape.brace.tulia",
          match: "\\{\\{|\\}\\}"
        },
        { include: "#escape-sequences" },
        { include: "#format-interpolation" }
      ]
    },
    "format-interpolation": {
      name: "meta.interpolation.tulia",
      begin: "\\{",
      beginCaptures: {
        0: { name: "punctuation.section.interpolation.begin.tulia" }
      },
      end: "\\}",
      endCaptures: {
        0: { name: "punctuation.section.interpolation.end.tulia" }
      },
      patterns: [
        {
          name: "constant.other.placeholder.tulia",
          match: ":(?:(?:[^}\"\\r\\n][<>^]|[<>^])?[+\\- ]?#?0?[0-9]*(?:\\.[0-9]+)?[dxXbozfeEgsrp]?)(?=\\})"
        },
        { include: "#interpolation-braces" },
        { include: "$self" }
      ]
    },
    "interpolation-braces": {
      begin: "\\.?\\{",
      beginCaptures: {
        0: { name: "punctuation.brackets.curly.tulia" }
      },
      end: "\\}",
      endCaptures: {
        0: { name: "punctuation.brackets.curly.tulia" }
      },
      patterns: [
        { include: "#interpolation-braces" },
        { include: "$self" }
      ]
    },

    chars: {
      name: "string.quoted.single.char.tulia",
      begin: "'",
      beginCaptures: {
        0: { name: "punctuation.definition.char.begin.tulia" }
      },
      end: "'",
      endCaptures: {
        0: { name: "punctuation.definition.char.end.tulia" }
      },
      patterns: [
        { include: "#escape-sequences" }
      ]
    },

    declarations: {
      patterns: [
        {
          comment: "Operator method declaration (op Type.borrow / op deref_mut)",
          match: `\\b(op)\\s+(?:([\\p{XID_Start}_][\\p{XID_Continue}]*)(?:!\\[[^\\]]*\\])?\\s*(\\.)\\s*)?(${tokens.contextualKeywords.opNames.join("|")})\\b`,
          captures: {
            1: { name: "keyword.declaration.function.tulia" },
            2: { name: "entity.name.type.tulia" },
            3: { name: "punctuation.accessor.tulia" },
            4: { name: "entity.name.function.operator.tulia" }
          }
        },
        {
          comment: "Extern function declaration",
          match: '\\b(extern)\\s+(?=")',
          captures: {
            1: { name: "keyword.other.extern.tulia" }
          }
        },
        {
          comment: "Function or method declaration: fun name / fun Type.method",
          match: "\\b(fun)\\s+(?:([\\p{XID_Start}_][\\p{XID_Continue}]*)\\s*(\\.)\\s*)?([\\p{XID_Start}_][\\p{XID_Continue}]*)(?=\\s*(?:!\\[|\\(|\\[))",
          captures: {
            1: { name: "keyword.declaration.function.tulia" },
            2: { name: "entity.name.type.tulia" },
            3: { name: "punctuation.accessor.tulia" },
            4: { name: "entity.name.function.tulia" }
          }
        },
        {
          comment: "Struct, enum, interface, or type alias declaration",
          match: "\\b(struct|enum|interface|type)\\s+([\\p{XID_Start}_][\\p{XID_Continue}]*)",
          captures: {
            1: { name: "keyword.declaration.type.tulia" },
            2: { name: "entity.name.type.tulia" }
          }
        },
        {
          comment: "Fits declaration: fits Interface for Type",
          match: "\\b(fits)\\s+([\\p{XID_Start}_][\\p{XID_Continue}]*)",
          captures: {
            1: { name: "keyword.declaration.tulia" },
            2: { name: "entity.name.type.tulia" }
          }
        },
        {
          comment: "Import declaration",
          match: "\\b(import)\\s+([\\p{XID_Start}_][\\p{XID_Continue}]*(?:\\.[\\p{XID_Start}_][\\p{XID_Continue}]*)*)",
          captures: {
            1: { name: "keyword.control.import.tulia" },
            2: { name: "entity.name.namespace.tulia" }
          }
        }
      ]
    },

    "contextual-constructs": {
      patterns: [
        {
          comment: "Contextual `select {` expression",
          match: "\\b(select)(?=\\s*\\{)",
          captures: {
            1: { name: "keyword.control.tulia" }
          }
        },
        {
          comment: "Contextual `after <expr> {` arm inside select (Phase 07)",
          match: "(?<=^|\\s)(after)(?=\\s+[^=;,}\\)]+\\{)",
          captures: {
            1: { name: "keyword.control.tulia" }
          }
        },
        {
          comment: "Contextual `region name(cap: ...)` / `(from: ...)`",
          match: `\\b(region)\\s+([\\p{XID_Start}_][\\p{XID_Continue}]*)\\s*(\\()\\s*(${tokens.contextualKeywords.regionOptions.join("|")})\\s*(:)`,
          captures: {
            1: { name: "keyword.control.memory.tulia" },
            2: { name: "variable.other.tulia" },
            3: { name: "punctuation.brackets.round.tulia" },
            4: { name: "keyword.other.tulia" },
            5: { name: "punctuation.separator.colon.tulia" }
          }
        },
        {
          comment: "Contextual `(a..b).by(step)` range step",
          match: "(?<=\\)\\.)\\b(by)\\b(?=\\s*\\()",
          captures: {
            1: { name: "keyword.control.tulia" }
          }
        },
        {
          comment: "Block/loop label `:name` before block/for/if/match/region or after break/continue/yield",
          match: "(:)\\s*([\\p{XID_Start}_][\\p{XID_Continue}]*)(?=\\s*(?:\\{|\\b(?:for|if|match|region)\\b|;))",
          captures: {
            1: { name: "punctuation.definition.label.tulia" },
            2: { name: "entity.name.label.tulia" }
          }
        },
        {
          comment: "Standalone wildcard `_`",
          match: "(?<![\\p{XID_Continue}])_(?![\\p{XID_Continue}])",
          name: "variable.language.wildcard.tulia"
        }
      ]
    },

    numbers: {
      patterns: [
        {
          comment: "Hexadecimal integer literal",
          match: "\\b0[xX][0-9a-fA-F](?:_?[0-9a-fA-F])*\\b",
          name: "constant.numeric.integer.hexadecimal.tulia"
        },
        {
          comment: "Binary integer literal",
          match: "\\b0[bB][01](?:_?[01])*\\b",
          name: "constant.numeric.integer.binary.tulia"
        },
        {
          comment: "Octal integer literal",
          match: "\\b0[oO][0-7](?:_?[0-7])*\\b",
          name: "constant.numeric.integer.octal.tulia"
        },
        {
          comment: "Base-62 integer literal (`0z` / `0Z`)",
          match: "\\b0[zZ][0-9A-Za-z](?:_?[0-9A-Za-z])*\\b",
          name: "constant.numeric.integer.base62.tulia"
        },
        {
          comment: "Floating-point literal (not preceded by `.` and not matching `..` range)",
          match: "(?<!\\.)\\b[0-9](?:_?[0-9])*(?:\\.(?!\\.)[0-9](?:_?[0-9])*(?:[eE][+-]?[0-9](?:_?[0-9])*)?|[eE][+-]?[0-9](?:_?[0-9])*)\\b",
          name: "constant.numeric.float.tulia"
        },
        {
          comment: "Tuple field access `t.0` or chained `t.0.1` (does not match `0..10`)",
          match: "(?<!\\.)(\\.)([0-9]+)",
          captures: {
            1: { name: "punctuation.accessor.tulia" },
            2: { name: "constant.numeric.integer.tuple-index.tulia" }
          }
        },
        {
          comment: "Decimal integer literal",
          match: "\\b[0-9](?:_?[0-9])*\\b",
          name: "constant.numeric.integer.decimal.tulia"
        }
      ]
    },

    keywords: {
      patterns: [
        {
          name: "keyword.control.tulia",
          match: wordGroup(tokens.keywords.control)
        },
        {
          name: "keyword.control.concurrency.tulia",
          match: wordGroup(tokens.keywords.concurrency)
        },
        {
          name: "keyword.declaration.tulia",
          match: wordGroup(tokens.keywords.declarations)
        },
        {
          name: "storage.modifier.tulia",
          match: wordGroup(tokens.keywords.modifiers)
        },
        {
          name: "variable.language.self.tulia",
          match: "\\bself\\b"
        },
        {
          name: "support.type.self.tulia",
          match: "\\bSelf\\b"
        },
        {
          name: "constant.language.boolean.tulia",
          match: wordGroup(tokens.keywords.booleans)
        },
        {
          name: "keyword.operator.logical.tulia",
          match: wordGroup(tokens.keywords.wordOperators)
        }
      ]
    },

    types: {
      patterns: [
        {
          name: "storage.type.numeric.tulia",
          match: `\\b(?:${tokens.types.arbitraryWidthIntPattern}|isize|usize|f32|f64|bigint|bigrat|bigfloat)\\b`
        },
        {
          name: "storage.type.primitive.tulia",
          match: "\\b(?:bool|char|str)\\b"
        },
        {
          name: "support.type.tulia",
          match: wordGroup(tokens.types.preludeTypes)
        },
        {
          name: "constant.language.enum-variant.tulia",
          match: wordGroup(tokens.types.preludeVariants)
        },
        {
          comment: "PascalCase user-defined types and enum variants",
          match: "\\b[A-Z][A-Za-z0-9_]*\\b",
          name: "entity.name.type.tulia"
        }
      ]
    },

    functions: {
      patterns: [
        {
          comment: "Prelude built-in function calls",
          match: `\\b(${tokens.types.preludeFunctions.join("|")})\\b(?=\\s*(?:!\\[|@\\(|\\())`,
          captures: {
            1: { name: "support.function.builtin.tulia" }
          }
        },
        {
          comment: "Function or method call",
          match: "\\b([\\p{XID_Start}_][\\p{XID_Continue}]*)(?=\\s*(?:!\\[|@\\(|\\())",
          captures: {
            1: { name: "entity.name.function.call.tulia" }
          }
        }
      ]
    },

    operators: {
      patterns: [
        {
          comment: "Postfix mutable borrow `.&mut`",
          match: "(\\.&)(mut)\\b",
          captures: {
            1: { name: "keyword.operator.borrow.tulia" },
            2: { name: "storage.modifier.tulia" }
          }
        },
        {
          comment: "Postfix borrow `.&` and deref `.*`",
          match: "\\.&|\\.\\*",
          name: "keyword.operator.borrow.tulia"
        },
        {
          comment: "Generic bracket `![` and struct literal `.{`",
          match: "!\\[|\\.\\{",
          name: "punctuation.brackets.special.tulia"
        },
        {
          name: "keyword.operator.range.tulia",
          match: opGroup(tokens.operators.rangeAndVariadic)
        },
        {
          name: "keyword.operator.arrow.tulia",
          match: opGroup(tokens.operators.arrows)
        },
        {
          name: "keyword.operator.comparison.tulia",
          match: opGroup(tokens.operators.comparison)
        },
        {
          name: "keyword.operator.assignment.tulia",
          match: opGroup(tokens.operators.assignment)
        },
        {
          name: "keyword.operator.arithmetic.tulia",
          match: opGroup(tokens.operators.arithmeticAndBitwise)
        },
        {
          name: "keyword.operator.try.tulia",
          match: "\\?"
        }
      ]
    },

    punctuation: {
      patterns: [
        { name: "punctuation.brackets.curly.tulia", match: "[{}]" },
        { name: "punctuation.brackets.round.tulia", match: "[()]" },
        { name: "punctuation.brackets.square.tulia", match: "[\\[\\]]" },
        { name: "punctuation.separator.comma.tulia", match: "," },
        { name: "punctuation.semi.tulia", match: ";" },
        { name: "punctuation.separator.colon.tulia", match: ":" },
        { name: "punctuation.accessor.tulia", match: "\\." }
      ]
    }
  }
};

const outPath = resolve(rootDir, "syntaxes/tulia.tmLanguage.json");
writeFileSync(outPath, JSON.stringify(grammar, null, 2) + "\n", "utf8");
console.log(`Generated ${outPath}`);
