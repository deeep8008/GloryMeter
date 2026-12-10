export interface CodeLanguageOption {
  id: string;
  label: string;
}

export const CODE_LANGUAGES: CodeLanguageOption[] = [
  { id: "python", label: "Python" },
  { id: "cpp", label: "C++" },
  { id: "java", label: "Java" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "go", label: "Go" },
  { id: "rust", label: "Rust" },
];

export function normalizeCodeLanguage(raw?: string): string {
  const lower = (raw || "").trim().toLowerCase();
  if (lower === "py" || lower === "python3") return "python";
  if (lower === "c++" || lower === "cc" || lower === "cxx") return "cpp";
  if (lower === "js") return "javascript";
  if (lower === "ts") return "typescript";
  if (lower === "golang") return "go";
  if (lower === "rs") return "rust";
  if (CODE_LANGUAGES.some((l) => l.id === lower)) return lower;
  return "python";
}

export type TokenKind =
  | "comment"
  | "string"
  | "keyword"
  | "control"
  | "type"
  | "function"
  | "number"
  | "operator"
  | "plain";

export interface HighlightToken {
  kind: TokenKind;
  value: string;
}

const KEYWORDS_BY_LANG: Record<string, Set<string>> = {
  python: new Set([
    "def",
    "class",
    "lambda",
    "global",
    "nonlocal",
    "and",
    "or",
    "not",
    "in",
    "is",
    "True",
    "False",
    "None",
    "del",
    "async",
  ]),
  cpp: new Set([
    "class",
    "struct",
    "public",
    "private",
    "protected",
    "const",
    "constexpr",
    "static",
    "virtual",
    "override",
    "inline",
    "template",
    "typename",
    "using",
    "namespace",
    "new",
    "delete",
    "true",
    "false",
    "nullptr",
    "auto",
  ]),
  java: new Set([
    "class",
    "interface",
    "extends",
    "implements",
    "public",
    "private",
    "protected",
    "static",
    "final",
    "new",
    "true",
    "false",
    "null",
  ]),
  javascript: new Set([
    "function",
    "class",
    "const",
    "let",
    "var",
    "new",
    "typeof",
    "instanceof",
    "in",
    "of",
    "true",
    "false",
    "null",
    "undefined",
    "async",
  ]),
  typescript: new Set([
    "function",
    "class",
    "interface",
    "type",
    "const",
    "let",
    "var",
    "new",
    "typeof",
    "instanceof",
    "in",
    "of",
    "true",
    "false",
    "null",
    "undefined",
    "async",
    "readonly",
  ]),
  go: new Set([
    "func",
    "type",
    "struct",
    "interface",
    "var",
    "const",
    "package",
    "import",
    "make",
    "new",
    "true",
    "false",
    "nil",
    "go",
    "defer",
  ]),
  rust: new Set([
    "fn",
    "struct",
    "enum",
    "impl",
    "trait",
    "let",
    "mut",
    "const",
    "pub",
    "use",
    "mod",
    "where",
    "true",
    "false",
    "Some",
    "None",
  ]),
};

const CONTROL_WORDS = new Set([
  "if",
  "elif",
  "else",
  "for",
  "while",
  "do",
  "switch",
  "case",
  "default",
  "break",
  "continue",
  "return",
  "yield",
  "try",
  "except",
  "catch",
  "finally",
  "throw",
  "raise",
  "with",
  "as",
  "pass",
  "import",
  "from",
  "export",
  "await",
  "match",
  "range",
]);

const TYPE_WORDS = new Set([
  "self",
  "cls",
  "this",
  "super",
  "int",
  "str",
  "float",
  "bool",
  "list",
  "dict",
  "set",
  "tuple",
  "void",
  "char",
  "double",
  "long",
  "short",
  "unsigned",
  "size_t",
  "string",
  "vector",
  "pair",
  "map",
  "unordered_map",
  "unordered_set",
  "queue",
  "stack",
  "priority_queue",
  "String",
  "Integer",
  "Boolean",
  "List",
  "ArrayList",
  "Map",
  "HashMap",
  "HashSet",
  "Set",
  "Arrays",
  "Collections",
  "Math",
  "Solution",
  "TreeNode",
  "ListNode",
  "Vec",
  "Option",
  "Result",
  "usize",
  "i32",
  "i64",
  "u32",
  "u64",
  "boolean",
  "number",
  "Array",
  "Map",
  "Object",
]);

const BUILTIN_FUNCS = new Set([
  "len",
  "range",
  "min",
  "max",
  "sum",
  "abs",
  "enumerate",
  "sorted",
  "reversed",
  "zip",
  "print",
  "ord",
  "chr",
  "bisect_left",
  "bisect_right",
  "heappush",
  "heappop",
  "lru_cache",
  "cache",
  "push_back",
  "pop_back",
  "emplace_back",
  "size",
  "empty",
  "begin",
  "end",
  "sort",
  "lower_bound",
  "upper_bound",
  "printf",
  "cout",
  "println",
]);

export const TOKEN_COLOR_CLASS: Record<TokenKind, string> = {
  comment: "text-[#6A9955] italic",
  string: "text-[#CE9178]",
  keyword: "text-[#569CD6]",
  control: "text-[#38BDF8]",
  type: "text-[#4EC9B0]",
  function: "text-[#DCDCAA]",
  number: "text-[#B5CEA8]",
  operator: "text-[#8B9EB3]",
  plain: "text-[#E2E8F0]",
};

/**
 * Tokenize a single line of code into LeetCode-like syntax tokens.
 */
export function tokenizeCodeLine(line: string, langRaw: string): HighlightToken[] {
  const lang = normalizeCodeLanguage(langRaw);
  const keywords = KEYWORDS_BY_LANG[lang] || KEYWORDS_BY_LANG.python;
  const tokens: HighlightToken[] = [];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Comments: Python # ... or C-style // ...
    if (
      (lang === "python" && ch === "#") ||
      (lang !== "python" && ch === "/" && line[i + 1] === "/")
    ) {
      tokens.push({ kind: "comment", value: line.slice(i) });
      break;
    }

    // C-style inline block comment /* ... */
    if (lang !== "python" && ch === "/" && line[i + 1] === "*") {
      const end = line.indexOf("*/", i + 2);
      const sliceEnd = end === -1 ? line.length : end + 2;
      tokens.push({ kind: "comment", value: line.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // C++ preprocessor directive (#include, #define)
    if (lang === "cpp" && ch === "#") {
      const match = line.slice(i).match(/^#[a-zA-Z_]\w*/);
      if (match) {
        tokens.push({ kind: "control", value: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // Strings ("...", '...', `...`)
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === "\\") {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ kind: "string", value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      const match = line.slice(i).match(/^(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)/);
      if (match) {
        tokens.push({ kind: "number", value: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // Identifiers & Keywords
    if (/[A-Za-z_]/.test(ch)) {
      const match = line.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (match) {
        const word = match[0];
        const nextNonSpace = line.slice(i + word.length).match(/^\s*(.)/)?.[1];

        let kind: TokenKind = "plain";
        if (keywords.has(word)) {
          kind = "keyword";
        } else if (CONTROL_WORDS.has(word)) {
          kind = "control";
        } else if (TYPE_WORDS.has(word)) {
          kind = "type";
        } else if (BUILTIN_FUNCS.has(word) || nextNonSpace === "(") {
          kind = "function";
        }

        tokens.push({ kind, value: word });
        i += word.length;
        continue;
      }
    }

    // Operators & punctuation
    if (/[=+\-*/<>!&|^%~?:;.,()[\]{}]/.test(ch)) {
      const match = line.slice(i).match(/^[=+\-*/<>!&|^%~?:;.,()[\]{}]+/);
      const val = match ? match[0] : ch;
      tokens.push({ kind: "operator", value: val });
      i += val.length;
      continue;
    }

    // Whitespace or any other char
    const spaceMatch = line.slice(i).match(/^\s+/);
    const val = spaceMatch ? spaceMatch[0] : ch;
    tokens.push({ kind: "plain", value: val });
    i += val.length;
  }

  return tokens;
}
