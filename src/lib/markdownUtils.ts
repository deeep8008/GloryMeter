export interface FencedCodeBlockMeta {
  ordinal: number;
  fenceLineIdx: number;
  bodyStartIdx: number;
  bodyEndIdx: number;
  rawLang: string;
  codeLines: string[];
}

const BR_TAG_END_RE = /<br\s*\/?>\s*$/i;
const BR_TAG_ALL_RE = /<br\s*\/?>/gi;

/**
 * Collapse Gemini/ChatGPT copy-paste artifacts where `<br>` followed by newlines
 * or blank lines splits a single Markdown table row across multiple lines.
 * Preserves fenced code blocks verbatim.
 */
export function normalizeGeminiMarkdown(raw: string): string {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inCodeFence = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      inCodeFence = !inCodeFence;
      out.push(line);
      i++;
      continue;
    }

    if (inCodeFence) {
      out.push(line);
      i++;
      continue;
    }

    // Detect a table row that starts with `|` but is split before its closing `|`
    if (
      trimmed.startsWith("|") &&
      (!trimmed.endsWith("|") || BR_TAG_END_RE.test(trimmed))
    ) {
      let buffer = line.trimEnd();
      let j = i + 1;

      while (j < lines.length) {
        const nextLine = lines[j];
        const nextTrimmed = nextLine.trim();

        // Skip blank lines inside an open broken table row
        if (nextTrimmed === "") {
          // Look ahead to make sure we don't swallow past the end of the table
          let k = j + 1;
          while (k < lines.length && lines[k].trim() === "") {
            k++;
          }
          if (k >= lines.length) break;
          const upcoming = lines[k].trim();
          if (
            upcoming.startsWith("|") ||
            upcoming.startsWith("#") ||
            upcoming.startsWith("```")
          ) {
            break;
          }
          j++;
          continue;
        }

        // Stop if a new row, heading, or code fence starts
        if (
          nextTrimmed.startsWith("|") ||
          nextTrimmed.startsWith("#") ||
          nextTrimmed.startsWith("```")
        ) {
          break;
        }

        if (BR_TAG_END_RE.test(buffer)) {
          buffer = buffer.replace(BR_TAG_END_RE, "<br />") + nextTrimmed;
        } else {
          buffer = `${buffer} ${nextTrimmed}`;
        }

        j++;
        if (buffer.trimEnd().endsWith("|") && !BR_TAG_END_RE.test(buffer)) {
          break;
        }
      }

      out.push(buffer.replace(BR_TAG_ALL_RE, "<br />"));
      i = j;
      continue;
    }

    if (trimmed.startsWith("|")) {
      out.push(line.replace(BR_TAG_ALL_RE, "<br />"));
    } else {
      out.push(line);
    }
    i++;
  }

  return out.join("\n");
}

/**
 * Extract fenced code blocks with their exact line indices in the raw Markdown string
 * so inline code editing and language switching mutate the original source cleanly.
 */
export function extractFencedCodeBlocks(raw: string): FencedCodeBlockMeta[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: FencedCodeBlockMeta[] = [];
  let i = 0;
  let ordinal = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("```")) {
      const fenceLineIdx = i;
      const rawLang = trimmed.slice(3).trim();
      const bodyStartIdx = i + 1;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push({
        ordinal: ordinal++,
        fenceLineIdx,
        bodyStartIdx,
        bodyEndIdx: i,
        rawLang,
        codeLines,
      });
    }
    i++;
  }

  return blocks;
}

interface MdastNode {
  type: string;
  value?: string;
  data?: {
    hProperties?: Record<string, unknown>;
  };
  children?: MdastNode[];
}

/**
 * Remark plugin: turn `<br>`, `<br/>`, `<br />` HTML nodes into mdast `break` nodes
 * without enabling full raw HTML parsing (preserving `vector<int>` etc. in prose).
 */
export function remarkBreakTags() {
  return (tree: MdastNode) => {
    const visit = (node: MdastNode) => {
      if (!node.children) return;
      for (let idx = 0; idx < node.children.length; idx++) {
        const child = node.children[idx];
        if (
          child.type === "html" &&
          typeof child.value === "string" &&
          /^(\s*<br\s*\/?>\s*)+$/i.test(child.value)
        ) {
          const count = (child.value.match(/<br\s*\/?>/gi) || []).length;
          const breaks: MdastNode[] = Array.from({ length: count }, () => ({
            type: "break",
          }));
          node.children.splice(idx, 1, ...breaks);
          idx += breaks.length - 1;
        } else {
          visit(child);
        }
      }
    };
    visit(tree);
  };
}

/**
 * Remark plugin: tag each fenced `code` block with its deterministic 0-based ordinal
 * (`data-code-index`) so StrictMode double-renders never drift.
 */
export function remarkIndexCodeBlocks() {
  return (tree: MdastNode) => {
    let ordinal = 0;
    const visit = (node: MdastNode) => {
      if (node.type === "code") {
        node.data = node.data || {};
        node.data.hProperties = {
          ...(node.data.hProperties || {}),
          "data-code-index": ordinal++,
        };
        return;
      }
      if (node.children) {
        for (const child of node.children) {
          visit(child);
        }
      }
    };
    visit(tree);
  };
}
