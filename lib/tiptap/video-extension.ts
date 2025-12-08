/**
 * Custom Tiptap Video Embed Extension
 *
 * Adds support for embedding YouTube and Vimeo videos in the editor.
 * Supports both manual embedding via toolbar button and auto-embedding
 * when a video URL is pasted on an empty line.
 */

import { Node, mergeAttributes } from "@tiptap/core";
import type { CommandProps } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { extractVideoEmbed, isVideoUrl } from "./utils";
import { VideoNodeView } from "./VideoNodeView";

export interface VideoOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    video: {
      /**
       * Add a video embed
       */
      setVideo: (options: { src: string }) => ReturnType;
    };
  }
}

export const Video = Node.create<VideoOptions>({
  name: "video",

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  group: "block",

  atom: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      embedUrl: {
        default: null,
      },
      type: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-video-embed="true"]',
      },
      {
        // Also match the old format for backwards compatibility
        tag: "div[data-video-embed]",
      },
    ];
  },

  /**
   * Use React NodeView for rendering in the editor.
   * This allows proper iframe load detection and skeleton->video transition.
   */
  addNodeView() {
    return ReactNodeViewRenderer(VideoNodeView);
  },

  renderHTML({ node }) {
    // Use the stored embedUrl directly (already extracted when the node was created)
    const embedUrl = node.attrs.embedUrl as string;
    const videoType = node.attrs.type as string;

    if (!embedUrl) {
      // Fallback: try to extract from src if embedUrl isn't set
      const embed = extractVideoEmbed(node.attrs.src as string);
      if (!embed) {
        return ["div", { class: "video-embed-error" }, "Invalid video URL"];
      }
      return [
        "div",
        mergeAttributes(this.options.HTMLAttributes, {
          "data-video-embed": "true",
          "data-video-type": embed.type,
        }),
        [
          "iframe",
          {
            src: embed.embedUrl,
            allow:
              "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
            allowfullscreen: "true",
            title: `${embed.type} video`,
          },
        ],
      ];
    }

    // Use data attributes for styling via CSS (not Tailwind classes)
    // This ensures videos render correctly when HTML is displayed via dangerouslySetInnerHTML
    return [
      "div",
      mergeAttributes(this.options.HTMLAttributes, {
        "data-video-embed": "true",
        "data-video-type": videoType || "video",
      }),
      [
        "iframe",
        {
          src: embedUrl,
          allow:
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
          allowfullscreen: "true",
          title: `${videoType || "Embedded"} video`,
        },
      ],
    ];
  },

  addCommands() {
    return {
      setVideo:
        (options: { src: string }) =>
        ({ commands }: CommandProps) => {
          const embed = extractVideoEmbed(options.src);
          if (!embed) {
            return false;
          }

          return commands.insertContent({
            type: this.name,
            attrs: {
              src: options.src,
              embedUrl: embed.embedUrl,
              type: embed.type,
            },
          });
        },
    };
  },

  /**
   * Add ProseMirror plugin for handling video URL paste.
   * Converts pasted video URLs to embedded videos when:
   * - The pasted content is ONLY a video URL (no other text)
   * - The URL is a valid YouTube or Vimeo link
   */
  addProseMirrorPlugins() {
    const editor = this.editor;

    return [
      new Plugin({
        key: new PluginKey("videoPaste"),
        props: {
          handlePaste: (view, event) => {
            // Get the pasted text
            const text = event.clipboardData?.getData("text/plain")?.trim();

            if (!text) {
              return false;
            }

            // Check if the entire pasted content is a single video URL
            // Don't convert if there's additional text
            if (!isVideoUrl(text)) {
              return false;
            }

            // Extract video embed info
            const embed = extractVideoEmbed(text);
            if (!embed) {
              return false;
            }

            // Check if we're on an empty line or at the start of a paragraph
            const { state } = view;
            const { selection } = state;
            const { $from } = selection;

            // Get the parent paragraph node
            const parentNode = $from.parent;

            // Only auto-embed if:
            // 1. We're in a paragraph
            // 2. The paragraph is empty OR we're at the start/end
            const isEmptyParagraph =
              parentNode.type.name === "paragraph" &&
              parentNode.textContent.length === 0;
            const isAtBoundary =
              parentNode.type.name === "paragraph" &&
              ($from.parentOffset === 0 ||
                $from.parentOffset === parentNode.textContent.length);

            if (!isEmptyParagraph && !isAtBoundary) {
              // Let it paste as regular text
              return false;
            }

            // Prevent the default paste and insert video node instead
            event.preventDefault();

            editor
              .chain()
              .focus()
              .insertContent({
                type: "video",
                attrs: {
                  src: text,
                  embedUrl: embed.embedUrl,
                  type: embed.type,
                },
              })
              .run();

            return true;
          },
        },
      }),
    ];
  },
});
