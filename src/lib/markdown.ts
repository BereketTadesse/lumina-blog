// Helpers for post bodies, which are stored as Markdown.
// Older posts are plain text; plain text is valid Markdown, so they still render.

/** Markdown -> readable plain text, for excerpts, cards and word counts. */
export const stripMarkdown = (markdown: string): string =>
  (markdown || "")
    .replace(/```[^\n]*\n([\s\S]*?)```/g, "$1") // fenced code: keep the code
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1") // images: keep alt text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links: keep the label
    .replace(/<[^>]+>/g, "") // stray HTML
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "") // headings
    .replace(/^[ \t]{0,3}>[ \t]?/gm, "") // blockquotes
    .replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+(?:\[[ xX]\][ \t]+)?/gm, "") // list markers, task boxes
    .replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, "") // horizontal rules
    .replace(/(\*\*|__)(.+?)\1/g, "$2") // bold
    .replace(/\*(.+?)\*/g, "$1") // italic *x*
    .replace(/(^|\W)_(.+?)_(?!\w)/g, "$1$2") // italic _x_ (not snake_case)
    .replace(/~~(.+?)~~/g, "$1") // strikethrough
    .replace(/`([^`]+)`/g, "$1") // inline code
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export const countWords = (markdown: string): number =>
  stripMarkdown(markdown).split(/\s+/).filter(Boolean).length;

const WORDS_PER_MINUTE = 200;

export const readingMinutes = (markdown: string): number =>
  Math.max(1, Math.ceil(countWords(markdown) / WORDS_PER_MINUTE));

/** A one-line plain-text preview of a Markdown body. */
export const toPlainExcerpt = (markdown: string, maxLength = 120): string => {
  const text = stripMarkdown(markdown).replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;
  // End on a whole word when there's one in the last fifth.
  const cut = text.slice(0, maxLength);
  const space = cut.lastIndexOf(" ");
  const clipped = space > maxLength * 0.8 ? cut.slice(0, space) : cut;
  return `${clipped.replace(/[\s,;:.!?-]+$/, "")}...`;
};
