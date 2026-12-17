import { describe, expect, it } from "vitest";
import { normalizeTag } from "./tags-api";

// Examples from the backend's answer doc; the frontend must agree with it.
describe("normalizeTag", () => {
  it.each([
    ["React JS", "react-js"],
    ["#Node.js", "nodejs"],
    ["  AI  ", "ai"],
    ["web_dev", "web-dev"],
    ["C++", "c"],
    ["--a---b--", "a-b"],
    ["ቡና", ""],
  ])("%s -> %s", (raw, expected) => {
    expect(normalizeTag(raw)).toBe(expected);
  });
});
