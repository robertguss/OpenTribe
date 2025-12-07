/**
 * Search Utility Functions
 *
 * Utility functions for global search functionality including
 * HTML stripping, query normalization, and preview text extraction.
 *
 * Used by search/queries.ts for the global search feature.
 */

/**
 * Strip HTML tags from string for plain text search.
 * Also handles common HTML entities.
 *
 * @param html - HTML string to strip
 * @returns Plain text string with HTML removed
 */
export function stripHtml(html: string): string {
  if (!html) return "";

  return html
    .replace(/<[^>]*>/g, " ") // Replace tags with space
    .replace(/&nbsp;/g, " ") // Replace &nbsp;
    .replace(/&amp;/g, "&") // Replace &amp;
    .replace(/&lt;/g, "<") // Replace &lt;
    .replace(/&gt;/g, ">") // Replace &gt;
    .replace(/&quot;/g, '"') // Replace &quot;
    .replace(/&#39;/g, "'") // Replace &#39;
    .replace(/&apos;/g, "'") // Replace &apos;
    .replace(/\s+/g, " ") // Collapse whitespace
    .trim();
}

/**
 * Normalize search query for matching.
 * Converts to lowercase and trims whitespace.
 *
 * @param query - Raw search query
 * @returns Normalized query string
 */
export function normalizeQuery(query: string): string {
  if (!query) return "";
  return query.toLowerCase().trim();
}

/**
 * Extract preview text centered around the first match.
 * Returns a snippet of text with context around the matched term.
 *
 * @param text - Full text to extract preview from
 * @param query - Search query to find in text
 * @param contextLength - Total length of preview (default 100)
 * @returns Preview text with ellipsis if truncated
 */
export function truncateWithContext(
  text: string,
  query: string,
  contextLength: number = 100
): string {
  if (!text) return "";
  if (!query) {
    // No query, return start of text
    return text.length > contextLength
      ? text.slice(0, contextLength) + "..."
      : text;
  }

  const normalizedText = text.toLowerCase();
  const normalizedQuery = query.toLowerCase();
  const matchIndex = normalizedText.indexOf(normalizedQuery);

  if (matchIndex === -1) {
    // No match found, return start of text
    return text.length > contextLength
      ? text.slice(0, contextLength) + "..."
      : text;
  }

  // Calculate window around match
  const halfContext = Math.floor((contextLength - query.length) / 2);
  let start = Math.max(0, matchIndex - halfContext);
  const end = Math.min(text.length, matchIndex + query.length + halfContext);

  // Try to adjust start to a word boundary
  if (start > 0) {
    const spaceIndex = text.indexOf(" ", start);
    if (spaceIndex !== -1 && spaceIndex < matchIndex) {
      start = spaceIndex + 1;
    }
  }

  let preview = text.slice(start, end);
  if (start > 0) preview = "..." + preview;
  if (end < text.length) preview = preview + "...";

  return preview;
}

/**
 * Check if a text contains the search query (case-insensitive).
 *
 * @param text - Text to search in
 * @param query - Normalized query to search for
 * @returns true if text contains query
 */
export function textContainsQuery(
  text: string | undefined | null,
  query: string
): boolean {
  if (!text || !query) return false;
  return text.toLowerCase().includes(query);
}
