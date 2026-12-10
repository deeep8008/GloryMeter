"use client";

import { useRef, useState } from "react";
import { DsaProblem } from "@/lib/types";
import {
  CODE_LANGUAGES,
  TOKEN_COLOR_CLASS,
  normalizeCodeLanguage,
  tokenizeCodeLine,
} from "@/lib/syntaxHighlight";
import {
  Heading1,
  Heading2,
  List,
  CheckSquare,
  Code2,
  Quote,
  Eye,
  PencilLine,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";

const CODE_LANG_STORAGE_KEY = "glorymeter_code_lang";

function getPreferredCodeLang(): string {
  if (typeof window === "undefined") return "python";
  return normalizeCodeLanguage(
    localStorage.getItem(CODE_LANG_STORAGE_KEY) || "python"
  );
}

function setPreferredCodeLang(lang: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CODE_LANG_STORAGE_KEY, normalizeCodeLanguage(lang));
}

function buildStarterTemplate(lang: string): string {
  const commentPrefix = lang === "python" ? "#" : "//";
  return `## Intuition & Pattern
- 

## Key Logic / Transition
- State: 
- Transition: 
- Base Case: 

## Dry Run & Edge Cases
- [ ] Empty / single element case
- [ ] Negative or duplicate values

## Complexity
- Time: O()
- Space: O()

\`\`\`${lang}
${commentPrefix} Paste clean solution or core snippet here
\`\`\`
`;
}

/**
 * Resolve problem notes from the new multi-line `notes` field or legacy `dpNotes`.
 */
export function getProblemNotesText(problem: DsaProblem): string {
  if (problem.notes !== undefined) {
    return problem.notes;
  }
  const dp = problem.dpNotes;
  if (!dp) return "";
  const lines: string[] = [];
  if (dp.state) lines.push(`- **State:** ${dp.state}`);
  if (dp.transition) lines.push(`- **Transition:** ${dp.transition}`);
  if (dp.baseCase) lines.push(`- **Base Case:** ${dp.baseCase}`);
  return lines.join("\n");
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#0E151F] border border-[#1B2838] text-[#00F0FF] font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length >= 4) {
      return (
        <strong key={idx} className="font-bold text-[#F8FAFC]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function CodeBlockCard({
  rawLang,
  codeLines,
  onChangeLang,
  onChangeCode,
  canEdit = false,
}: {
  rawLang: string;
  codeLines: string[];
  onChangeLang?: (newLang: string) => void;
  onChangeCode?: (nextCode: string) => void;
  canEdit?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [isEditingCode, setIsEditingCode] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lang = normalizeCodeLanguage(rawLang);
  const codeText = codeLines.join("\n");

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(codeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setIsEditingCode(false);
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = codeText.slice(0, start) + "  " + codeText.slice(end);
      onChangeCode?.(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const startCodeEdit = (e: React.MouseEvent) => {
    if (!canEdit || !onChangeCode) return;
    e.stopPropagation();
    setIsEditingCode(true);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const editorRows = Math.min(26, Math.max(4, codeLines.length + 1));

  return (
    <div
      className={`my-2.5 rounded-xl bg-[#04070B] border overflow-hidden transition-colors ${
        isEditingCode
          ? "border-[#00F0FF] shadow-[0_0_12px_rgba(0,240,255,0.12)]"
          : "border-[#1B2838]"
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Code Block Header Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0E151F] border-b border-[#1B2838]">
        <div className="flex items-center gap-2">
          {onChangeLang ? (
            <select
              value={lang}
              onChange={(e) => {
                e.stopPropagation();
                onChangeLang(e.target.value);
              }}
              aria-label="Code language"
              className="bg-[#070B10] border border-[#1B2838] hover:border-[#00F0FF]/50 rounded-md px-2 py-0.5 text-[11px] font-mono font-semibold text-[#00F0FF] focus:outline-none focus:border-[#00F0FF] cursor-pointer"
            >
              {CODE_LANGUAGES.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-[11px] font-mono font-semibold text-[#00F0FF]">
              {CODE_LANGUAGES.find((l) => l.id === lang)?.label || lang}
            </span>
          )}

          {canEdit && onChangeCode && (
            <span className="text-[10px] font-mono text-[#5E7187]">
              {isEditingCode ? "Editing · Auto-saving" : "Click code to edit"}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="px-2 py-0.5 rounded-md hover:bg-[#141E2B] text-[11px] text-[#8B9EB3] hover:text-[#F8FAFC] flex items-center gap-1 cursor-pointer transition-colors"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#00FF9D]" />
              <span className="text-[#00FF9D]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Inline Real-Time Code Editor OR Syntax-Highlighted Lines */}
      {isEditingCode && onChangeCode ? (
        <div className="flex bg-[#04070B]">
          <div className="py-3 pl-3 pr-2 text-right select-none text-xs font-mono text-[#5E7187]/70 leading-relaxed flex-shrink-0">
            {codeLines.map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
          <textarea
            ref={textareaRef}
            value={codeText}
            onChange={(e) => onChangeCode(e.target.value)}
            onKeyDown={handleCodeKeyDown}
            onBlur={() => setIsEditingCode(false)}
            rows={editorRows}
            spellCheck={false}
            aria-label="Inline code editor"
            className="flex-1 bg-[#04070B] py-3 pr-3 text-xs font-mono text-[#F8FAFC] focus:outline-none resize-y leading-relaxed"
          />
        </div>
      ) : (
        <pre
          onClick={startCodeEdit}
          className={`p-3 text-xs font-mono overflow-x-auto leading-relaxed ${
            canEdit && onChangeCode ? "cursor-text" : ""
          }`}
        >
          <code>
            {codeLines.map((codeLine, lineIdx) => {
              const tokens = tokenizeCodeLine(codeLine, lang);
              return (
                <div key={lineIdx} className="flex">
                  <span className="w-7 pr-3 text-right select-none text-[#5E7187]/70 flex-shrink-0">
                    {lineIdx + 1}
                  </span>
                  <span className="flex-1 whitespace-pre">
                    {tokens.length > 0 ? (
                      tokens.map((tok, tIdx) => (
                        <span key={tIdx} className={TOKEN_COLOR_CLASS[tok.kind]}>
                          {tok.value}
                        </span>
                      ))
                    ) : (
                      " "
                    )}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      )}
    </div>
  );
}

export function NotionNotesViewer({
  content,
  blurred = false,
  onContentChange,
  onStartEditNotes,
}: {
  content: string;
  blurred?: boolean;
  onContentChange?: (nextContent: string) => void;
  onStartEditNotes?: () => void;
}) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];

  const updateFenceLanguage = (fenceLineIndex: number, newLang: string) => {
    if (!onContentChange) return;
    setPreferredCodeLang(newLang);
    const updatedLines = [...lines];
    updatedLines[fenceLineIndex] = `\`\`\`${newLang}`;
    onContentChange(updatedLines.join("\n"));
  };

  const updateFenceBody = (
    startLineIdx: number,
    endLineIdx: number,
    nextCode: string
  ) => {
    if (!onContentChange) return;
    const before = lines.slice(0, startLineIdx);
    const after = lines.slice(endLineIdx);
    const bodyLines = nextCode.replace(/\r\n/g, "\n").split("\n");
    onContentChange([...before, ...bodyLines, ...after].join("\n"));
  };

  let i = 0;
  let codeBlockOrdinal = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block ```...```
    if (line.trim().startsWith("```")) {
      const fenceLineIdx = i;
      const rawLang = line.trim().slice(3).trim();
      const bodyStartIdx = i + 1;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      const bodyEndIdx = i; // points to closing ``` line (or lines.length)
      const currentOrdinal = codeBlockOrdinal++;

      blocks.push(
        <CodeBlockCard
          key={`code-block-${currentOrdinal}`}
          rawLang={rawLang}
          codeLines={codeLines}
          canEdit={!blurred && Boolean(onContentChange)}
          onChangeLang={
            onContentChange
              ? (nextLang) => updateFenceLanguage(fenceLineIdx, nextLang)
              : undefined
          }
          onChangeCode={
            onContentChange
              ? (nextCode) => updateFenceBody(bodyStartIdx, bodyEndIdx, nextCode)
              : undefined
          }
        />
      );
      i++;
      continue;
    }

    const trimmed = line.trim();

    if (!trimmed) {
      blocks.push(<div key={`sp-${i}`} className="h-2" />);
    } else if (trimmed === "---" || trimmed === "***") {
      blocks.push(
        <hr key={`hr-${i}`} className="my-2.5 border-[#1B2838]" />
      );
    } else if (trimmed.startsWith("### ")) {
      blocks.push(
        <h4
          key={`h3-${i}`}
          className="text-xs font-bold uppercase tracking-wider text-[#00FF9D] pt-1.5"
        >
          {renderInlineFormatting(trimmed.slice(4))}
        </h4>
      );
    } else if (trimmed.startsWith("## ")) {
      blocks.push(
        <h3
          key={`h2-${i}`}
          className="text-sm font-bold text-[#00F0FF] pt-2 pb-0.5 border-b border-[#1B2838]/70"
        >
          {renderInlineFormatting(trimmed.slice(3))}
        </h3>
      );
    } else if (trimmed.startsWith("# ")) {
      blocks.push(
        <h2
          key={`h1-${i}`}
          className="text-base font-extrabold text-[#F8FAFC] pt-2"
        >
          {renderInlineFormatting(trimmed.slice(2))}
        </h2>
      );
    } else if (trimmed.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="my-1 px-3 py-2 rounded-r-xl border-l-2 border-[#00F0FF] bg-[#00F0FF]/[0.05] text-xs text-[#F8FAFC] leading-relaxed"
        >
          {renderInlineFormatting(trimmed.slice(2))}
        </blockquote>
      );
    } else if (/^- \[( |x|X)\] /.test(trimmed)) {
      const checked = trimmed[3].toLowerCase() === "x";
      blocks.push(
        <div
          key={`chk-${i}`}
          className="flex items-start gap-2 text-xs leading-relaxed pl-1"
        >
          <span
            className={`mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 text-[9px] font-bold ${
              checked
                ? "bg-[#00FF9D] border-[#00FF9D] text-[#070B10]"
                : "border-[#273A50] bg-[#0B1017]"
            }`}
          >
            {checked ? "✓" : ""}
          </span>
          <span
            className={
              checked ? "text-[#5E7187] line-through" : "text-[#8B9EB3]"
            }
          >
            {renderInlineFormatting(trimmed.slice(6))}
          </span>
        </div>
      );
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      blocks.push(
        <div
          key={`li-${i}`}
          className="flex items-start gap-2 text-xs text-[#8B9EB3] leading-relaxed pl-1"
        >
          <span className="text-[#00F0FF] mt-0.5 select-none">•</span>
          <span className="flex-1">
            {renderInlineFormatting(trimmed.slice(2))}
          </span>
        </div>
      );
    } else if (/^\d+\.\s+/.test(trimmed)) {
      const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
      blocks.push(
        <div
          key={`ol-${i}`}
          className="flex items-start gap-2 text-xs text-[#8B9EB3] leading-relaxed pl-1"
        >
          <span className="text-[#00F0FF] font-mono font-semibold select-none">
            {match?.[1]}
          </span>
          <span className="flex-1">
            {renderInlineFormatting(match?.[2] || "")}
          </span>
        </div>
      );
    } else {
      blocks.push(
        <p key={`p-${i}`} className="text-xs text-[#8B9EB3] leading-relaxed">
          {renderInlineFormatting(line)}
        </p>
      );
    }
    i++;
  }

  return (
    <div
      onClick={() => {
        if (!blurred && onStartEditNotes) {
          onStartEditNotes();
        }
      }}
      className={`rounded-xl bg-[#070B10] border border-[#1B2838] p-4 space-y-1 max-h-[520px] overflow-y-auto transition-all duration-200 ${
        blurred
          ? "blur-sm hover:blur-none select-none cursor-help"
          : onStartEditNotes
          ? "cursor-text hover:border-[#273A50]"
          : ""
      }`}
    >
      {blocks}
    </div>
  );
}

interface NotionNotesEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onBlurEditor?: () => void;
}

export default function NotionNotesEditor({
  value,
  onChange,
  placeholder = "Write your Notion-style study notes here... (supports # Headings, - Bullets, - [ ] Checklists, > Callouts, ```python / ```cpp Code blocks — add 50-100+ lines freely)",
  autoFocus = false,
  onBlurEditor,
}: NotionNotesEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [codeLang, setCodeLang] = useState<string>(() =>
    getPreferredCodeLang()
  );

  const lineCount = value ? value.split("\n").length : 0;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  const insertSnippet = (prefix: string, suffix = "", lineStart = false) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(value ? `${value}\n${prefix}${suffix}` : `${prefix}${suffix}`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);

    let insertText = `${prefix}${selected}${suffix}`;
    if (lineStart && start > 0 && value[start - 1] !== "\n") {
      insertText = `\n${insertText}`;
    }

    const next = value.slice(0, start) + insertText + value.slice(end);
    onChange(next);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + insertText.length - suffix.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleLangChange = (nextLang: string) => {
    const normalized = normalizeCodeLanguage(nextLang);
    setCodeLang(normalized);
    setPreferredCodeLang(normalized);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape" && onBlurEditor) {
      e.preventDefault();
      onBlurEditor();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      insertSnippet("  ");
    }
  };

  const handleContainerBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!onBlurEditor) return;
    const nextFocus = e.relatedTarget as Node | null;
    if (nextFocus && containerRef.current?.contains(nextFocus)) {
      return;
    }
    onBlurEditor();
  };

  return (
    <div
      ref={containerRef}
      onBlur={handleContainerBlur}
      className="rounded-xl bg-[#070B10] border border-[#00F0FF]/70 transition-colors overflow-hidden shadow-[0_0_12px_rgba(0,240,255,0.1)]"
    >
      {/* Notion-style Formatting Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0E151F] border-b border-[#1B2838]">
        <div className="flex flex-wrap items-center gap-1">
          <ToolbarBtn
            onClick={() => insertSnippet("# ", "", true)}
            title="Heading 1"
            icon={<Heading1 className="w-3.5 h-3.5" />}
          />
          <ToolbarBtn
            onClick={() => insertSnippet("## ", "", true)}
            title="Heading 2"
            icon={<Heading2 className="w-3.5 h-3.5" />}
          />
          <ToolbarBtn
            onClick={() => insertSnippet("- ", "", true)}
            title="Bullet List"
            icon={<List className="w-3.5 h-3.5" />}
          />
          <ToolbarBtn
            onClick={() => insertSnippet("- [ ] ", "", true)}
            title="Checklist"
            icon={<CheckSquare className="w-3.5 h-3.5" />}
          />
          <ToolbarBtn
            onClick={() => insertSnippet("> Key insight: ", "", true)}
            title="Callout Block"
            icon={<Quote className="w-3.5 h-3.5" />}
          />
          <ToolbarBtn
            onClick={() => insertSnippet(`\`\`\`${codeLang}\n`, "\n```", true)}
            title={`Insert ${CODE_LANGUAGES.find((l) => l.id === codeLang)?.label || codeLang} Code Block`}
            icon={<Code2 className="w-3.5 h-3.5" />}
          />

          <select
            value={codeLang}
            onChange={(e) => handleLangChange(e.target.value)}
            aria-label="Default code block language"
            title="Code block language"
            className="ml-1 bg-[#070B10] border border-[#1B2838] hover:border-[#00F0FF]/50 rounded-md px-2 py-1 text-[11px] font-mono text-[#00F0FF] focus:outline-none focus:border-[#00F0FF] cursor-pointer"
          >
            {CODE_LANGUAGES.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          {!value.trim() && (
            <button
              type="button"
              onClick={() => onChange(buildStarterTemplate(codeLang))}
              className="ml-1 px-2 py-1 rounded-md bg-[#00F0FF]/10 hover:bg-[#00F0FF]/20 border border-[#00F0FF]/30 text-[#00F0FF] text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              title="Insert structured DSA study note template"
            >
              <Sparkles className="w-3 h-3" />
              Template
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setPreviewMode(!previewMode)}
          className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
            previewMode
              ? "bg-[#00F0FF] text-[#070B10] border-[#00F0FF]"
              : "bg-[#070B10] text-[#8B9EB3] border-[#1B2838] hover:text-[#F8FAFC]"
          }`}
        >
          {previewMode ? (
            <>
              <PencilLine className="w-3 h-3" />
              Edit
            </>
          ) : (
            <>
              <Eye className="w-3 h-3" />
              Preview
            </>
          )}
        </button>
      </div>

      {/* Editor Canvas or Live Preview */}
      {previewMode ? (
        <div className="p-3">
          {value.trim() ? (
            <NotionNotesViewer
              content={value}
              onContentChange={onChange}
            />
          ) : (
            <p className="text-xs text-[#5E7187] italic py-10 text-center">
              Nothing written yet. Switch back to Edit to start taking notes.
            </p>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocus}
          rows={14}
          placeholder={placeholder}
          className="w-full min-h-[260px] max-h-[60vh] bg-[#070B10] px-4 py-3 text-xs sm:text-sm font-mono text-[#F8FAFC] placeholder:text-[#5E7187] focus:outline-none resize-y leading-relaxed"
        />
      )}

      {/* Notion-style Footer Status Bar */}
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#0B1017] border-t border-[#1B2838] text-[11px] text-[#5E7187] font-mono">
        <span>
          Auto-saves live · Markdown (# Heading, - Bullet, ```{codeLang})
        </span>
        <span>
          {lineCount} {lineCount === 1 ? "line" : "lines"} · {wordCount} words
        </span>
      </div>
    </div>
  );
}

function ToolbarBtn({
  onClick,
  title,
  icon,
}: {
  onClick: () => void;
  title: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="p-1.5 rounded-md text-[#8B9EB3] hover:text-[#00F0FF] hover:bg-[#141E2B] transition-colors cursor-pointer"
    >
      {icon}
    </button>
  );
}
