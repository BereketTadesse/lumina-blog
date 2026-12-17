// Pure text transforms for the Markdown editor. Each one takes the textarea's
// text and selection and returns the replacement to make plus the new selection.

export interface Selection {
  value: string;
  start: number;
  end: number;
}

export interface Edit {
  /** Range of the original text to replace. */
  from: number;
  to: number;
  insert: string;
  /** Selection after the edit, in the new text. */
  selStart: number;
  selEnd: number;
}

/** Wrap the selection in a marker (`**`, `_`, `` ` ``), or unwrap it if already wrapped. */
export const toggleWrap = ({ value, start, end }: Selection, marker: string, placeholder: string): Edit => {
  const m = marker.length;
  const before = value.slice(start - m, start);
  const after = value.slice(end, end + m);

  if (before === marker && after === marker) {
    const inner = value.slice(start, end);
    return { from: start - m, to: end + m, insert: inner, selStart: start - m, selEnd: end - m };
  }

  const inner = value.slice(start, end) || placeholder;
  return {
    from: start,
    to: end,
    insert: `${marker}${inner}${marker}`,
    selStart: start + m,
    selEnd: start + m + inner.length,
  };
};

const lineRange = (value: string, start: number, end: number) => {
  const from = value.lastIndexOf("\n", start - 1) + 1;
  const nl = value.indexOf("\n", end);
  return { from, to: nl === -1 ? value.length : nl };
};

const HEADING = /^#{1,6}\s+/;
const LIST = /^(\s*)(?:[-*+]|\d+\.)\s+/;

type LineKind = "h2" | "h3" | "quote" | "ul" | "ol";

const PREFIX_MATCH: Record<LineKind, RegExp> = {
  h2: /^##\s+/,
  h3: /^###\s+/,
  quote: /^>\s?/,
  ul: /^\s*[-*+]\s+/,
  ol: /^\s*\d+\.\s+/,
};

/** Add or remove a line prefix (heading, quote, list) on every selected line. */
export const toggleLinePrefix = ({ value, start, end }: Selection, kind: LineKind): Edit => {
  const { from, to } = lineRange(value, start, end);
  const lines = value.slice(from, to).split("\n");
  const contentLines = lines.filter((l) => l.trim());
  const allHave = contentLines.length > 0 && contentLines.every((l) => PREFIX_MATCH[kind].test(l));

  let n = 0;
  const next = lines.map((line) => {
    if (allHave) return line.replace(PREFIX_MATCH[kind], "");
    if (!line.trim() && lines.length > 1) return line;

    // Swap other block prefixes rather than stacking them ("## - item").
    const bare = line.replace(HEADING, "").replace(LIST, "$1");
    const prefix = { h2: "## ", h3: "### ", quote: "> ", ul: "- ", ol: `${++n}. ` }[kind];
    return prefix + bare;
  });

  const insert = next.join("\n");
  const single = lines.length === 1;
  return {
    from,
    to,
    insert,
    // One line: keep the caret at the end of it. Several: select the block.
    selStart: single ? from + insert.length : from,
    selEnd: from + insert.length,
  };
};

/** `[text](url)` with the URL selected for typing over. */
export const insertLink = ({ value, start, end }: Selection, url = "https://"): Edit => {
  const text = value.slice(start, end) || "link text";
  const insert = `[${text}](${url})`;
  const urlStart = start + text.length + 3;
  return { from: start, to: end, insert, selStart: urlStart, selEnd: urlStart + url.length };
};

/** `![alt](url)` on its own line, with the URL selected. */
export const insertImage = ({ value, start, end }: Selection, url = "https://"): Edit => {
  const alt = value.slice(start, end) || "Image description";
  const lead = start > 0 && value[start - 1] !== "\n" ? "\n\n" : "";
  const trail = value[end] && value[end] !== "\n" ? "\n\n" : "";
  const insert = `${lead}![${alt}](${url})${trail}`;
  const urlStart = start + lead.length + alt.length + 4;
  return { from: start, to: end, insert, selStart: urlStart, selEnd: urlStart + url.length };
};

/** Fenced code block around the selection (or an empty one). */
export const insertCodeBlock = ({ value, start, end }: Selection): Edit => {
  const code = value.slice(start, end);
  const lead = start > 0 && value[start - 1] !== "\n" ? "\n" : "";
  const insert = `${lead}\`\`\`\n${code}\n\`\`\`\n`;
  const codeStart = start + lead.length + 4;
  return { from: start, to: end, insert, selStart: codeStart, selEnd: codeStart + code.length };
};

/**
 * Enter inside a list item or quote continues it ("- " / "2. " / "> ").
 * Enter on an empty item ends the list. Returns null when Enter should behave normally.
 */
export const continueBlock = ({ value, start, end }: Selection): Edit | null => {
  if (start !== end) return null;
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const line = value.slice(lineStart, start);

  // Don't continue inside a fenced code block.
  const fences = (value.slice(0, lineStart).match(/^```/gm) || []).length;
  if (fences % 2 === 1) return null;

  const match = line.match(/^(\s*)([-*+]|\d+\.|>)(\s+)(\[[ xX]\]\s+)?/);
  if (!match) return null;

  const [whole, indent, marker, space, task] = match;
  if (line.trim() === whole.trim()) {
    // Empty item: remove the marker and stop the list.
    return { from: lineStart, to: start, insert: "", selStart: lineStart, selEnd: lineStart };
  }

  const nextMarker = /^\d+\.$/.test(marker) ? `${parseInt(marker, 10) + 1}.` : marker;
  const insert = `\n${indent}${nextMarker}${space}${task ? "[ ] " : ""}`;
  return { from: start, to: end, insert, selStart: start + insert.length, selEnd: start + insert.length };
};

export const looksLikeUrl = (text: string) => /^https?:\/\/\S+$/i.test(text.trim());
