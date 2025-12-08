"use client";

import { useEffect, useRef, useState } from "react";
import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";

/**
 * React NodeView component for video embeds in the Tiptap editor.
 * Handles iframe loading state to show skeleton -> video transition.
 */
export function VideoNodeView({ node }: NodeViewProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const { embedUrl, type } = node.attrs as {
    embedUrl: string;
    type: string;
  };

  // Handle iframe load event
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      setIsLoaded(true);
    };

    iframe.addEventListener("load", handleLoad);

    // Check if already loaded (for cached iframes)
    if (iframe.contentWindow) {
      // Give it a moment to load
      const timer = setTimeout(() => {
        if (!isLoaded) {
          setIsLoaded(true);
        }
      }, 3000); // Fallback after 3 seconds

      return () => {
        clearTimeout(timer);
        iframe.removeEventListener("load", handleLoad);
      };
    }

    return () => {
      iframe.removeEventListener("load", handleLoad);
    };
  }, [embedUrl, isLoaded]);

  if (!embedUrl) {
    return (
      <NodeViewWrapper>
        <div className="video-embed-error">Invalid video URL</div>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper>
      <div data-video-embed="true" data-video-type={type || "video"}>
        <iframe
          ref={iframeRef}
          src={embedUrl}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title={`${type || "Embedded"} video`}
          className={isLoaded ? "loaded" : ""}
        />
      </div>
    </NodeViewWrapper>
  );
}
