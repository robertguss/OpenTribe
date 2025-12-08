"use client";

import { memo, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface PostContentProps {
  contentHtml: string;
  className?: string;
  onClick?: () => void;
}

/**
 * Memoized component for rendering post HTML content.
 *
 * This prevents unnecessary re-renders of embedded iframes (videos)
 * when parent components re-render due to scroll events or other state changes.
 *
 * Also handles iframe load detection to trigger CSS skeleton-to-video transition.
 */
export const PostContent = memo(function PostContent({
  contentHtml,
  className,
  onClick,
}: PostContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Attach load listeners to video iframes for smooth fade-in transition
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const iframes = container.querySelectorAll(
      '[data-video-embed] iframe, [data-video-embed="true"] iframe'
    );

    const handleLoad = (event: Event) => {
      const iframe = event.target as HTMLIFrameElement;
      iframe.classList.add("loaded");
    };

    iframes.forEach((iframe) => {
      // Check if already loaded (for cached iframes)
      if ((iframe as HTMLIFrameElement).contentWindow) {
        try {
          // If we can access contentDocument, it's loaded (same-origin)
          // For cross-origin (YouTube/Vimeo), we rely on the load event
          iframe.addEventListener("load", handleLoad);
        } catch {
          // Cross-origin, just add listener
          iframe.addEventListener("load", handleLoad);
        }
      } else {
        iframe.addEventListener("load", handleLoad);
      }
    });

    // Cleanup
    return () => {
      iframes.forEach((iframe) => {
        iframe.removeEventListener("load", handleLoad);
      });
    };
  }, [contentHtml]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "prose prose-sm dark:prose-invert max-w-none",
        onClick && "cursor-pointer",
        className
      )}
      onClick={onClick}
      dangerouslySetInnerHTML={{ __html: contentHtml }}
    />
  );
});
