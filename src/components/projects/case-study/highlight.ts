/**
 * Tiny, dependency-free token colouring for case-study snippets.
 * It is deliberately approximate (comments, strings, keywords, numbers), not a parser:
 * the goal is a calmer read of short excerpts, not IDE-grade highlighting.
 */

export type TokenType = "plain" | "comment" | "string" | "keyword" | "number";

export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS = [
  // JS / TS
  "const", "let", "var", "function", "return", "if", "else", "for", "while", "do", "switch", "case", "break",
  "continue", "import", "from", "export", "default", "class", "extends", "new", "async", "await", "try",
  "catch", "finally", "throw", "typeof", "instanceof", "in", "of", "type", "interface", "as", "null",
  "undefined", "true", "false", "this", "void", "yield",
  // Python
  "def", "lambda", "with", "pass", "None", "True", "False", "and", "or", "not", "is", "elif", "except",
  "raise", "self",
  // Kotlin
  "fun", "val", "when", "object", "data", "private", "public", "override", "suspend", "companion",
  // Solidity / Circom
  "contract", "pragma", "solidity", "mapping", "address", "uint256", "require", "emit", "payable",
  "external", "view", "returns", "memory", "signal", "template", "component", "input", "output", "main",
];
const KEYWORD_SET = new Set(KEYWORDS);

/** Languages whose line comments start with `#` rather than `//`. */
const HASH_COMMENT = new Set(["python", "py", "bash", "sh", "shell", "yaml", "yml", "toml", "ruby"]);

export function tokenize(code: string, language: string): Token[] {
  const lang = language.toLowerCase();
  const lineComment = HASH_COMMENT.has(lang) ? "#[^\\n]*" : "\\/\\/[^\\n]*";
  const pattern = new RegExp(
    [
      `(${lineComment}|\\/\\*[\\s\\S]*?\\*\\/)`, // 1 comment
      "(\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'|`(?:\\\\.|[^`\\\\])*`)", // 2 string
      "\\b(\\d+(?:\\.\\d+)?(?:e-?\\d+)?)\\b", // 3 number
      "\\b([A-Za-z_][A-Za-z0-9_]*)\\b", // 4 identifier
    ].join("|"),
    "g",
  );

  const tokens: Token[] = [];
  let last = 0;
  const push = (type: TokenType, text: string) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === type) prev.text += text;
    else tokens.push({ type, text });
  };

  for (const m of code.matchAll(pattern)) {
    const start = m.index ?? 0;
    push("plain", code.slice(last, start));
    if (m[1]) push("comment", m[1]);
    else if (m[2]) push("string", m[2]);
    else if (m[3]) push("number", m[3]);
    else if (m[4]) push(KEYWORD_SET.has(m[4]) ? "keyword" : "plain", m[4]);
    last = start + m[0].length;
  }
  push("plain", code.slice(last));
  return tokens;
}
