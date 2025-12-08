"use client";

import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCommandPalette } from "./CommandPalette";

/**
 * Search Button Component
 *
 * Displays a search button in the header that opens the command palette.
 * Shows keyboard shortcut hint on hover/focus.
 */
export function SearchButton() {
  const { openCommandPalette } = useCommandPalette();
  // Detect Mac platform - safe to check on client, SSR defaults to Ctrl
  const isMac =
    typeof window !== "undefined" && navigator.userAgent.includes("Mac");

  return (
    <Button
      variant="outline"
      size="sm"
      className="relative h-9 w-9 p-0 xl:h-9 xl:w-60 xl:justify-start xl:px-3 xl:py-2"
      onClick={openCommandPalette}
    >
      <SearchIcon className="h-4 w-4 xl:mr-2" />
      <span className="hidden xl:inline-flex">Search...</span>
      <kbd className="bg-muted pointer-events-none absolute top-[50%] right-1.5 hidden h-5 translate-y-[-50%] items-center gap-1 rounded border px-1.5 font-mono text-[10px] font-medium opacity-100 select-none xl:flex">
        <span className="text-xs" suppressHydrationWarning>
          {isMac ? "\u2318" : "Ctrl"}
        </span>
        K
      </kbd>
    </Button>
  );
}
