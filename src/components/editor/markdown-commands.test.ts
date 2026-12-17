import { describe, expect, it } from "vitest";
import { continueBlock, insertLink, toggleLinePrefix, toggleWrap, type Edit } from "./markdown-commands";
import { readingMinutes, stripMarkdown, toPlainExcerpt } from "@/lib/markdown";

const applyEdit = (value: string, e: Edit) => value.slice(0, e.from) + e.insert + value.slice(e.to);

describe("toggleWrap", () => {
  it("wraps the selection and keeps it selected", () => {
    const value = "make this bold";
    const e = toggleWrap({ value, start: 10, end: 14 }, "**", "bold text");
    const next = applyEdit(value, e);
    expect(next).toBe("make this **bold**");
    expect(next.slice(e.selStart, e.selEnd)).toBe("bold");
  });

  it("unwraps when already wrapped", () => {
    const value = "make this **bold**";
    const e = toggleWrap({ value, start: 12, end: 16 }, "**", "bold text");
    expect(applyEdit(value, e)).toBe("make this bold");
  });

  it("inserts a selected placeholder with no selection", () => {
    const e = toggleWrap({ value: "", start: 0, end: 0 }, "_", "italic text");
    const next = applyEdit("", e);
    expect(next).toBe("_italic text_");
    expect(next.slice(e.selStart, e.selEnd)).toBe("italic text");
  });
});

describe("toggleLinePrefix", () => {
  it("numbers an ordered list across lines", () => {
    const value = "one\ntwo\nthree";
    expect(applyEdit(value, toggleLinePrefix({ value, start: 0, end: value.length }, "ol"))).toBe("1. one\n2. two\n3. three");
  });

  it("removes a prefix every line already has", () => {
    const value = "- a\n- b";
    expect(applyEdit(value, toggleLinePrefix({ value, start: 0, end: value.length }, "ul"))).toBe("a\nb");
  });

  it("replaces a heading level instead of stacking", () => {
    const value = "### Title";
    expect(applyEdit(value, toggleLinePrefix({ value, start: 3, end: 3 }, "h2"))).toBe("## Title");
  });
});

describe("insertLink", () => {
  it("uses the selection as link text and selects the URL", () => {
    const value = "see docs";
    const e = insertLink({ value, start: 4, end: 8 });
    const next = applyEdit(value, e);
    expect(next).toBe("see [docs](https://)");
    expect(next.slice(e.selStart, e.selEnd)).toBe("https://");
  });
});

describe("continueBlock", () => {
  it("continues a bulleted list", () => {
    const value = "- first";
    const e = continueBlock({ value, start: value.length, end: value.length })!;
    expect(applyEdit(value, e)).toBe("- first\n- ");
  });

  it("increments a numbered list", () => {
    const value = "1. first";
    const e = continueBlock({ value, start: value.length, end: value.length })!;
    expect(applyEdit(value, e)).toBe("1. first\n2. ");
  });

  it("ends the list on an empty item", () => {
    const value = "- first\n- ";
    const e = continueBlock({ value, start: value.length, end: value.length })!;
    expect(applyEdit(value, e)).toBe("- first\n");
  });

  it("does nothing inside a code block or on plain text", () => {
    const code = "```\n- not a list";
    expect(continueBlock({ value: code, start: code.length, end: code.length })).toBeNull();
    expect(continueBlock({ value: "hello", start: 5, end: 5 })).toBeNull();
  });
});

describe("markdown text helpers", () => {
  it("strips syntax for excerpts", () => {
    const md = "## Intro\n\nSome **bold** and a [link](https://x.y).\n\n- item\n\n![cat](https://x.y/c.png)";
    expect(stripMarkdown(md)).toBe("Intro\n\nSome bold and a link.\n\nitem\n\ncat");
    expect(toPlainExcerpt(md, 20)).toBe("Intro Some bold and...");
    expect(stripMarkdown("use my_var_name and _this_")).toBe("use my_var_name and this");
  });

  it("estimates reading time from words", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes(Array(401).fill("word").join(" "))).toBe(3);
  });
});
