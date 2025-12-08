/**
 * Tests for HTML sanitization utilities.
 */

import { describe, it, expect } from "vitest";
import { sanitizeContentHtml, containsSuspiciousContent } from "./sanitize";

describe("sanitizeContentHtml", () => {
  describe("XSS Prevention", () => {
    it("should remove script tags and content", () => {
      const input = '<p>Hello</p><script>alert("xss")</script><p>World</p>';
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("<script");
      expect(result).not.toContain("alert");
      expect(result).toContain("<p>Hello</p>");
      expect(result).toContain("<p>World</p>");
    });

    it("should remove inline event handlers", () => {
      const input = '<img src="x" onerror="alert(\'xss\')">';
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("onerror");
      expect(result).not.toContain("alert");
    });

    it("should remove onclick handlers", () => {
      const input = "<div onclick=\"alert('xss')\">Click me</div>";
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("onclick");
      expect(result).not.toContain("alert");
    });

    it("should remove javascript: URLs", () => {
      const input = "<a href=\"javascript:alert('xss')\">Click</a>";
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("javascript:");
    });

    it("should remove vbscript: URLs", () => {
      const input = "<a href=\"vbscript:msgbox('xss')\">Click</a>";
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("vbscript:");
    });

    it("should remove style tags", () => {
      const input =
        "<p>Hello</p><style>body { background: url('javascript:alert'); }</style>";
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("<style");
      expect(result).not.toContain("background");
    });

    it("should remove iframe tags from non-video sources", () => {
      const input = '<iframe src="https://evil.com"></iframe>';
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("<iframe");
      expect(result).not.toContain("evil.com");
    });

    it("should remove iframe tags with malicious video-like URLs", () => {
      const input =
        '<iframe src="https://evil.com/youtube.com/embed/abc"></iframe>';
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("<iframe");
    });

    it("should remove form tags", () => {
      const input =
        '<form action="https://evil.com"><input type="text"></form>';
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("<form");
      expect(result).not.toContain("<input");
    });

    it("should remove SVG onload handlers", () => {
      const input = "<svg onload=\"alert('xss')\"></svg>";
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("onload");
      expect(result).not.toContain("alert");
    });

    it("should remove expression() CSS", () => {
      const input = '<div style="background: expression(alert())">Test</div>';
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("expression");
    });
  });

  describe("Allowed Content", () => {
    it("should preserve basic text formatting", () => {
      const input = "<p><strong>Bold</strong> and <em>italic</em></p>";
      const result = sanitizeContentHtml(input);
      expect(result).toContain("<strong>Bold</strong>");
      expect(result).toContain("<em>italic</em>");
    });

    it("should preserve headings", () => {
      const input = "<h1>Title</h1><h2>Subtitle</h2>";
      const result = sanitizeContentHtml(input);
      expect(result).toContain("<h1>Title</h1>");
      expect(result).toContain("<h2>Subtitle</h2>");
    });

    it("should preserve lists", () => {
      const input = "<ul><li>Item 1</li><li>Item 2</li></ul>";
      const result = sanitizeContentHtml(input);
      expect(result).toContain("<ul>");
      expect(result).toContain("<li>Item 1</li>");
    });

    it("should preserve safe links with http/https", () => {
      const input = '<a href="https://example.com">Link</a>';
      const result = sanitizeContentHtml(input);
      expect(result).toContain('href="https://example.com"');
    });

    it("should add rel and target attributes to links", () => {
      const input = '<a href="https://example.com">Link</a>';
      const result = sanitizeContentHtml(input);
      expect(result).toContain('rel="noopener noreferrer nofollow"');
      expect(result).toContain('target="_blank"');
    });

    it("should preserve images with safe src", () => {
      const input = '<img src="https://example.com/image.png" alt="Image">';
      const result = sanitizeContentHtml(input);
      expect(result).toContain('src="https://example.com/image.png"');
      expect(result).toContain('alt="Image"');
    });

    it("should preserve code blocks", () => {
      const input = "<pre><code>const x = 1;</code></pre>";
      const result = sanitizeContentHtml(input);
      expect(result).toContain("<pre>");
      expect(result).toContain("<code>");
      expect(result).toContain("const x = 1;");
    });

    it("should preserve blockquotes", () => {
      const input = "<blockquote>A famous quote</blockquote>";
      const result = sanitizeContentHtml(input);
      expect(result).toContain("<blockquote>A famous quote</blockquote>");
    });

    it("should preserve mention spans with data attributes", () => {
      const input =
        '<span class="mention" data-mention="user" data-id="123">@user</span>';
      const result = sanitizeContentHtml(input);
      expect(result).toContain("data-mention");
      expect(result).toContain("data-id");
    });

    it("should preserve YouTube embed iframes", () => {
      const input =
        '<div data-video-embed="true"><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" allowfullscreen="true" title="YouTube video"></iframe></div>';
      const result = sanitizeContentHtml(input);
      expect(result).toContain("<iframe");
      expect(result).toContain("https://www.youtube.com/embed/dQw4w9WgXcQ");
      expect(result).toContain('allowfullscreen="true"');
    });

    it("should preserve Vimeo embed iframes", () => {
      const input =
        '<div data-video-embed="true"><iframe src="https://player.vimeo.com/video/123456789" allowfullscreen="true" title="Vimeo video"></iframe></div>';
      const result = sanitizeContentHtml(input);
      expect(result).toContain("<iframe");
      expect(result).toContain("https://player.vimeo.com/video/123456789");
    });

    it("should preserve video embed div data attributes", () => {
      const input =
        '<div data-video-embed="true" data-video-type="youtube"><iframe src="https://www.youtube.com/embed/abc123"></iframe></div>';
      const result = sanitizeContentHtml(input);
      expect(result).toContain('data-video-embed="true"');
      expect(result).toContain('data-video-type="youtube"');
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty string", () => {
      expect(sanitizeContentHtml("")).toBe("");
    });

    it("should handle null/undefined gracefully", () => {
      expect(sanitizeContentHtml(null as unknown as string)).toBe("");
      expect(sanitizeContentHtml(undefined as unknown as string)).toBe("");
    });

    it("should handle plain text without tags", () => {
      const input = "Just plain text";
      const result = sanitizeContentHtml(input);
      expect(result).toBe("Just plain text");
    });

    it("should handle nested malicious content", () => {
      const input =
        '<div><p onclick="alert()"><script>bad()</script>Safe text</p></div>';
      const result = sanitizeContentHtml(input);
      expect(result).not.toContain("onclick");
      expect(result).not.toContain("<script");
      expect(result).toContain("Safe text");
    });
  });
});

describe("containsSuspiciousContent", () => {
  it("should detect script tags", () => {
    expect(containsSuspiciousContent("<script>alert()</script>")).toBe(true);
  });

  it("should detect event handlers", () => {
    expect(containsSuspiciousContent('<img onerror="alert()">')).toBe(true);
  });

  it("should detect javascript: URLs", () => {
    expect(containsSuspiciousContent('href="javascript:alert()"')).toBe(true);
  });

  it("should return false for safe content", () => {
    expect(
      containsSuspiciousContent("<p>Hello <strong>world</strong></p>")
    ).toBe(false);
  });

  it("should detect data: URLs (non-image)", () => {
    expect(containsSuspiciousContent('href="data:text/html,<script>"')).toBe(
      true
    );
  });

  it("should allow data:image URLs", () => {
    expect(containsSuspiciousContent('src="data:image/png;base64,..."')).toBe(
      false
    );
  });

  it("should detect unsafe iframes", () => {
    expect(
      containsSuspiciousContent('<iframe src="https://evil.com"></iframe>')
    ).toBe(true);
  });

  it("should allow safe YouTube iframes", () => {
    expect(
      containsSuspiciousContent(
        '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>'
      )
    ).toBe(false);
  });

  it("should allow safe Vimeo iframes", () => {
    expect(
      containsSuspiciousContent(
        '<iframe src="https://player.vimeo.com/video/123456789"></iframe>'
      )
    ).toBe(false);
  });
});
