/**
 * Hashtag Extension for Tiptap
 *
 * Provides #hashtag support similar to @mentions.
 * When user types # followed by text, suggests matching hashtags.
 */

import { Node, mergeAttributes } from "@tiptap/core";
import Suggestion, { type SuggestionOptions } from "@tiptap/suggestion";

export interface HashtagOptions {
  HTMLAttributes: Record<string, unknown>;
  suggestion: Omit<SuggestionOptions, "editor">;
}

/**
 * Hashtag node extension for Tiptap
 *
 * Usage:
 * ```typescript
 * Hashtag.configure({
 *   HTMLAttributes: { class: "hashtag" },
 *   suggestion: { ... },
 * })
 * ```
 */
export const Hashtag = Node.create<HashtagOptions>({
  name: "hashtag",

  group: "inline",

  inline: true,

  selectable: false,

  atom: true,

  addOptions() {
    return {
      HTMLAttributes: {},
      suggestion: {
        char: "#",
        allowSpaces: false,
        startOfLine: false,
        allowedPrefixes: [" "],
      },
    };
  },

  addAttributes() {
    return {
      tag: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("data-tag") ||
          element.textContent?.replace(/^#/, ""),
        renderHTML: (attributes) => {
          if (!attributes.tag) {
            return {};
          }
          return {
            "data-tag": attributes.tag,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-hashtag="true"]',
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(
        {
          "data-hashtag": "true",
          "data-tag": node.attrs.tag,
        },
        this.options.HTMLAttributes,
        HTMLAttributes
      ),
      `#${node.attrs.tag}`,
    ];
  },

  renderText({ node }) {
    return `#${node.attrs.tag}`;
  },

  addKeyboardShortcuts() {
    return {
      Backspace: () =>
        this.editor.commands.command(({ tr, state }) => {
          let isHashtag = false;
          const { selection } = state;
          const { empty, anchor } = selection;

          if (!empty) {
            return false;
          }

          state.doc.nodesBetween(anchor - 1, anchor, (node, pos) => {
            if (node.type.name === this.name) {
              isHashtag = true;
              tr.insertText("", pos, pos + node.nodeSize);
              return false;
            }
          });

          return isHashtag;
        }),
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },
});

/**
 * Common hashtag suggestions
 * These are shown when user starts typing a hashtag
 */
export const commonHashtags = [
  "discussion",
  "question",
  "help",
  "announcement",
  "tip",
  "tutorial",
  "feedback",
  "idea",
  "bug",
  "feature",
  "resource",
  "update",
  "intro",
  "welcome",
  "showcase",
];

/**
 * Filter hashtags by query
 */
export function filterHashtags(
  query: string,
  suggestions: string[] = commonHashtags
): string[] {
  const normalizedQuery = query.toLowerCase();
  return suggestions
    .filter((tag) => tag.toLowerCase().startsWith(normalizedQuery))
    .slice(0, 5);
}
