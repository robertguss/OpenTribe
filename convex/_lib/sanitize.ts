/**
 * HTML Sanitization Utilities
 *
 * Server-side sanitization to prevent XSS attacks.
 * All user-provided HTML content MUST be sanitized before storage.
 *
 * Uses a custom whitelist-based sanitizer that works in Convex's runtime.
 * Strips dangerous elements, attributes, and URL schemes while preserving
 * legitimate Tiptap editor output.
 */

/**
 * Allowed HTML tags for post/comment content.
 * These match the elements produced by Tiptap editor.
 */
const ALLOWED_TAGS = new Set([
  // Text structure
  "p",
  "br",
  "hr",
  // Headings
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  // Text formatting
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "del",
  "mark",
  "sub",
  "sup",
  "small",
  // Lists
  "ul",
  "ol",
  "li",
  // Links
  "a",
  // Code
  "code",
  "pre",
  // Quotes
  "blockquote",
  // Images (from Tiptap image extension)
  "img",
  // Spans (for mentions, highlights)
  "span",
  // Divs (for containers)
  "div",
  // Video embeds (YouTube/Vimeo only - validated by isSafeVideoEmbedUrl)
  "iframe",
]);

/**
 * Allowed attributes per tag.
 * Only these attributes are preserved; all others are stripped.
 */
const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel", "title"]),
  img: new Set(["src", "alt", "title", "width", "height"]),
  span: new Set(["class", "data-mention", "data-id", "data-type"]),
  div: new Set(["class", "data-video-embed", "data-video-type"]),
  pre: new Set(["class"]),
  code: new Set(["class"]),
  p: new Set(["class"]),
  iframe: new Set([
    "src",
    "allow",
    "allowfullscreen",
    "title",
    "width",
    "height",
  ]),
};

/**
 * Dangerous URL patterns that should be blocked.
 */
const DANGEROUS_URL_PATTERNS = [
  /^javascript:/i,
  /^vbscript:/i,
  /^data:(?!image\/)/i, // Allow data: only for images
  /^file:/i,
];

/**
 * Tags that should be completely removed (including content).
 */
const FORBIDDEN_TAGS = new Set([
  "script",
  "style",
  // "iframe" is allowed for video embeds but restricted to safe sources (YouTube/Vimeo)
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "form",
  "input",
  "button",
  "select",
  "textarea",
  "meta",
  "link",
  "base",
  "noscript",
]);

/**
 * Event handler attributes that should always be removed.
 */
const EVENT_HANDLER_PATTERN = /^on\w+$/i;

/**
 * Check if a URL is safe (not a dangerous scheme).
 */
function isSafeUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return !DANGEROUS_URL_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Allowed video embed URL patterns.
 * Only these sources are allowed for iframe src attributes.
 */
const SAFE_VIDEO_EMBED_PATTERNS = [
  // YouTube embed URLs
  /^https:\/\/www\.youtube\.com\/embed\/[a-zA-Z0-9_-]+/,
  /^https:\/\/youtube\.com\/embed\/[a-zA-Z0-9_-]+/,
  // Vimeo embed URLs
  /^https:\/\/player\.vimeo\.com\/video\/\d+/,
];

/**
 * Check if a URL is a safe video embed URL (YouTube or Vimeo).
 */
function isSafeVideoEmbedUrl(url: string): boolean {
  const trimmed = url.trim();
  return SAFE_VIDEO_EMBED_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Check if a class name is allowed.
 * Allows common Tiptap/prose/hljs classes, blocks everything else.
 */
function isAllowedClass(className: string): boolean {
  const allowedPrefixes = [
    "prose",
    "hljs",
    "ProseMirror",
    "mention",
    "text-",
    "bg-",
    "font-",
    "leading-",
    "tracking-",
    "whitespace-",
  ];
  return allowedPrefixes.some((prefix) => className.startsWith(prefix));
}

/**
 * Sanitize class attribute value.
 */
function sanitizeClasses(classValue: string): string {
  return classValue
    .split(/\s+/)
    .filter((cls) => cls && isAllowedClass(cls))
    .join(" ");
}

/**
 * Sanitize HTML content from Tiptap editor.
 *
 * Removes dangerous elements and attributes while preserving
 * legitimate formatting from the editor.
 *
 * @param html - Raw HTML string from user input
 * @returns Sanitized HTML safe for rendering
 */
export function sanitizeContentHtml(html: string): string {
  if (!html || typeof html !== "string") {
    return "";
  }

  let result = html;

  // Step 1: Remove forbidden tags and their content
  for (const tag of FORBIDDEN_TAGS) {
    // Remove opening and closing tags with content
    const tagPattern = new RegExp(`<${tag}[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi");
    result = result.replace(tagPattern, "");
    // Also remove self-closing versions
    const selfClosingPattern = new RegExp(`<${tag}[^>]*\\/?>`, "gi");
    result = result.replace(selfClosingPattern, "");
  }

  // Step 2: Remove all event handler attributes (onclick, onerror, etc.)
  result = result.replace(/\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Step 3: Process each tag to sanitize attributes
  result = result.replace(
    /<(\/?)?(\w+)([^>]*)>/g,
    (match, isClosing, tagName, attributes) => {
      const lowerTag = tagName.toLowerCase();

      // If closing tag, just return it if allowed
      if (isClosing) {
        return ALLOWED_TAGS.has(lowerTag) ? `</${lowerTag}>` : "";
      }

      // If tag not allowed, remove it (but keep content)
      if (!ALLOWED_TAGS.has(lowerTag)) {
        return "";
      }

      // Parse and sanitize attributes
      const allowedAttrs = ALLOWED_ATTRIBUTES[lowerTag] || new Set<string>();
      const sanitizedAttrs: string[] = [];

      // Match all attributes: name="value", name='value', or name=value
      const attrPattern = /(\w+(?:-\w+)*)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/g;
      let attrMatch;

      while ((attrMatch = attrPattern.exec(attributes)) !== null) {
        const attrName = attrMatch[1].toLowerCase();
        const attrValue = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";

        // Skip event handlers
        if (EVENT_HANDLER_PATTERN.test(attrName)) {
          continue;
        }

        // Only allow whitelisted attributes for this tag
        if (!allowedAttrs.has(attrName)) {
          continue;
        }

        // Sanitize specific attributes
        if (attrName === "href" || attrName === "src") {
          if (!isSafeUrl(attrValue)) {
            continue; // Skip dangerous URLs
          }
          // For iframes, only allow safe video embed URLs (YouTube/Vimeo)
          if (lowerTag === "iframe" && attrName === "src") {
            if (!isSafeVideoEmbedUrl(attrValue)) {
              return ""; // Remove the entire iframe if src is not a safe video embed
            }
          }
        }

        if (attrName === "class") {
          const sanitizedClass = sanitizeClasses(attrValue);
          if (sanitizedClass) {
            sanitizedAttrs.push(`class="${sanitizedClass}"`);
          }
          continue;
        }

        // Escape quotes in value
        const escapedValue = attrValue.replace(/"/g, "&quot;");
        sanitizedAttrs.push(`${attrName}="${escapedValue}"`);
      }

      // For anchor tags, ensure safe link behavior
      if (lowerTag === "a") {
        // Add rel="noopener noreferrer nofollow" if not present
        if (!sanitizedAttrs.some((attr) => attr.startsWith("rel="))) {
          sanitizedAttrs.push('rel="noopener noreferrer nofollow"');
        }
        // Add target="_blank" if href is external
        if (!sanitizedAttrs.some((attr) => attr.startsWith("target="))) {
          sanitizedAttrs.push('target="_blank"');
        }
      }

      // Reconstruct tag
      const attrsStr =
        sanitizedAttrs.length > 0 ? " " + sanitizedAttrs.join(" ") : "";

      // Handle self-closing tags
      if (
        attributes.trim().endsWith("/") ||
        ["br", "hr", "img"].includes(lowerTag)
      ) {
        return `<${lowerTag}${attrsStr} />`;
      }

      return `<${lowerTag}${attrsStr}>`;
    }
  );

  // Step 4: Final cleanup - remove any remaining dangerous patterns
  // Remove javascript: in any context that might have been missed
  result = result.replace(/javascript\s*:/gi, "");
  result = result.replace(/vbscript\s*:/gi, "");

  // Remove expression() CSS
  result = result.replace(/expression\s*\(/gi, "");

  // Remove -moz-binding
  result = result.replace(/-moz-binding\s*:/gi, "");

  return result;
}

/**
 * Check if HTML contains potentially dangerous content.
 *
 * Useful for logging/alerting without blocking.
 * Note: Safe video iframes (YouTube/Vimeo) are not considered suspicious.
 *
 * @param html - HTML string to check
 * @returns true if suspicious patterns detected
 */
export function containsSuspiciousContent(html: string): boolean {
  const suspiciousPatterns = [
    /<script/i,
    /<style/i,
    /javascript:/i,
    /vbscript:/i,
    /data:(?!image)/i,
    /on\w+\s*=/i, // Event handlers like onclick=, onerror=
    // Note: iframes are allowed for safe video embeds, checked separately
    /<object/i,
    /<embed/i,
    /<form/i,
    /<input/i,
    /<button/i,
    /expression\s*\(/i,
    /-moz-binding/i,
  ];

  // Check basic suspicious patterns first
  if (suspiciousPatterns.some((pattern) => pattern.test(html))) {
    return true;
  }

  // Check for iframes - only suspicious if they don't point to safe video sources
  const iframeMatches = html.matchAll(
    /<iframe[^>]*src\s*=\s*["']([^"']+)["'][^>]*>/gi
  );
  for (const match of iframeMatches) {
    const src = match[1];
    if (!isSafeVideoEmbedUrl(src)) {
      return true;
    }
  }

  return false;
}
