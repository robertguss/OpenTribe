/**
 * Tests for Search Utility Functions
 */

import { describe, it, expect } from "vitest";
import {
  stripHtml,
  normalizeQuery,
  truncateWithContext,
  textContainsQuery,
} from "./search";

describe("stripHtml", () => {
  it("should remove basic HTML tags", () => {
    expect(stripHtml("<p>Hello World</p>")).toBe("Hello World");
  });

  it("should remove nested HTML tags", () => {
    expect(stripHtml("<div><p>Hello <strong>World</strong></p></div>")).toBe(
      "Hello World"
    );
  });

  it("should replace &nbsp; with space", () => {
    expect(stripHtml("Hello&nbsp;World")).toBe("Hello World");
  });

  it("should replace common HTML entities", () => {
    expect(stripHtml("&amp; &lt; &gt; &quot; &#39;")).toBe("& < > \" '");
  });

  it("should collapse multiple whitespace into single space", () => {
    expect(stripHtml("<p>Hello</p>   <p>World</p>")).toBe("Hello World");
  });

  it("should trim leading and trailing whitespace", () => {
    expect(stripHtml("  <p>Hello</p>  ")).toBe("Hello");
  });

  it("should handle empty string", () => {
    expect(stripHtml("")).toBe("");
  });

  it("should handle string with no HTML", () => {
    expect(stripHtml("Just plain text")).toBe("Just plain text");
  });

  it("should handle self-closing tags", () => {
    expect(stripHtml("Hello<br/>World")).toBe("Hello World");
  });

  it("should handle complex HTML with attributes", () => {
    expect(
      stripHtml('<a href="https://example.com" class="link">Click here</a>')
    ).toBe("Click here");
  });
});

describe("normalizeQuery", () => {
  it("should convert to lowercase", () => {
    expect(normalizeQuery("HELLO")).toBe("hello");
  });

  it("should trim whitespace", () => {
    expect(normalizeQuery("  hello  ")).toBe("hello");
  });

  it("should handle mixed case and whitespace", () => {
    expect(normalizeQuery("  HeLLo WoRLD  ")).toBe("hello world");
  });

  it("should handle empty string", () => {
    expect(normalizeQuery("")).toBe("");
  });

  it("should preserve internal spaces", () => {
    expect(normalizeQuery("hello world")).toBe("hello world");
  });
});

describe("truncateWithContext", () => {
  it("should return full text if shorter than context length", () => {
    expect(truncateWithContext("Short text", "text", 100)).toBe("Short text");
  });

  it("should truncate long text without match", () => {
    const longText = "This is a very long text that should be truncated";
    const result = truncateWithContext(longText, "nonexistent", 20);
    expect(result.length).toBeLessThanOrEqual(23); // 20 + "..."
    expect(result).toContain("...");
  });

  it("should center preview around match", () => {
    const text =
      "The quick brown fox jumps over the lazy dog and runs away quickly";
    const result = truncateWithContext(text, "lazy", 30);
    expect(result).toContain("lazy");
    expect(result.length).toBeLessThanOrEqual(36); // 30 + "..." at both ends
  });

  it("should add leading ellipsis when truncating from start", () => {
    const text =
      "This is a very long text with the keyword somewhere in the middle";
    const result = truncateWithContext(text, "keyword", 30);
    expect(result.startsWith("...")).toBe(true);
    expect(result).toContain("keyword");
  });

  it("should add trailing ellipsis when truncating at end", () => {
    const text =
      "The keyword is at the start of this very long text that continues";
    const result = truncateWithContext(text, "keyword", 30);
    expect(result).toContain("keyword");
    expect(result.endsWith("...")).toBe(true);
  });

  it("should handle case-insensitive matching", () => {
    const text = "Hello WORLD this is a test";
    const result = truncateWithContext(text, "world", 100);
    expect(result).toContain("WORLD");
  });

  it("should handle empty text", () => {
    expect(truncateWithContext("", "query", 100)).toBe("");
  });

  it("should handle empty query", () => {
    const text = "Some text here";
    expect(truncateWithContext(text, "", 100)).toBe("Some text here");
  });

  it("should truncate from start when query is empty and text is long", () => {
    const longText =
      "This is a very long text that should be truncated from the start";
    const result = truncateWithContext(longText, "", 20);
    expect(result).toBe("This is a very long ...");
  });
});

describe("textContainsQuery", () => {
  it("should return true for matching text", () => {
    expect(textContainsQuery("Hello World", "world")).toBe(true);
  });

  it("should be case-insensitive", () => {
    expect(textContainsQuery("HELLO WORLD", "hello")).toBe(true);
  });

  it("should return false for non-matching text", () => {
    expect(textContainsQuery("Hello World", "foo")).toBe(false);
  });

  it("should handle null text", () => {
    expect(textContainsQuery(null, "query")).toBe(false);
  });

  it("should handle undefined text", () => {
    expect(textContainsQuery(undefined, "query")).toBe(false);
  });

  it("should handle empty query", () => {
    expect(textContainsQuery("Hello World", "")).toBe(false);
  });

  it("should handle partial matches", () => {
    expect(textContainsQuery("Hello World", "llo")).toBe(true);
  });
});
