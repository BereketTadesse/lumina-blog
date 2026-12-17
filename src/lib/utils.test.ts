import { describe, expect, it } from "vitest";
import { postPath, profilePath, USERNAME_PATTERN } from "./utils";

describe("postPath", () => {
  it("uses the backend slug (the address previews and the sitemap use)", () => {
    expect(postPath({ id: "abc", title: "Hello World", slug: "hello-world" })).toBe("/post/hello-world");
  });

  it("falls back to the older title-id form without a slug", () => {
    expect(postPath({ id: "abc", title: "Hello World" })).toBe("/posts/hello-world-abc");
  });
});

describe("profilePath", () => {
  it("uses /@username for valid usernames", () => {
    expect(profilePath({ id: "1", username: "abebe_k" })).toBe("/@abebe_k");
  });

  it("falls back to the ID page for names that break the rule", () => {
    expect(profilePath({ id: "1", username: "abebe kebede" })).toBe("/user-detail/1");
    expect(profilePath({ id: "1", username: "ab" })).toBe("/user-detail/1");
  });

  it("matches the backend username rule", () => {
    expect(USERNAME_PATTERN.test("A_b9")).toBe(true);
    expect(USERNAME_PATTERN.test("a".repeat(31))).toBe(false);
    expect(USERNAME_PATTERN.test("abe-be")).toBe(false);
  });
});
