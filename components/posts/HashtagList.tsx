"use client";

import { forwardRef, useImperativeHandle, useState, useCallback } from "react";
import { Hash } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HashtagListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

interface HashtagListProps {
  items: string[];
  command: (props: { tag: string }) => void;
}

export const HashtagList = forwardRef<HashtagListRef, HashtagListProps>(
  (props, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);

    // Ensure selectedIndex is always valid for current items
    const validIndex =
      props.items.length > 0
        ? Math.min(selectedIndex, props.items.length - 1)
        : 0;

    const selectItem = useCallback(
      (index: number) => {
        const item = props.items[index];
        if (item) {
          props.command({ tag: item });
        }
      },
      [props]
    );

    const upHandler = useCallback(() => {
      setSelectedIndex((prev) => {
        const length = props.items.length;
        if (length === 0) return 0;
        return (prev + length - 1) % length;
      });
    }, [props.items.length]);

    const downHandler = useCallback(() => {
      setSelectedIndex((prev) => {
        const length = props.items.length;
        if (length === 0) return 0;
        return (prev + 1) % length;
      });
    }, [props.items.length]);

    const enterHandler = useCallback(() => {
      selectItem(validIndex);
    }, [selectItem, validIndex]);

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }: { event: KeyboardEvent }) => {
        if (event.key === "ArrowUp") {
          upHandler();
          return true;
        }
        if (event.key === "ArrowDown") {
          downHandler();
          return true;
        }
        if (event.key === "Enter") {
          enterHandler();
          return true;
        }
        return false;
      },
    }));

    if (props.items.length === 0) {
      return null;
    }

    return (
      <div className="bg-popover text-popover-foreground z-50 min-w-[180px] overflow-hidden rounded-md border p-1 shadow-md">
        {props.items.map((item, index) => (
          <button
            key={item}
            className={cn(
              "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition-colors outline-none",
              index === validIndex
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent hover:text-accent-foreground"
            )}
            onClick={() => selectItem(index)}
            type="button"
          >
            <Hash className="h-4 w-4 text-blue-500" />
            <span className="font-medium text-blue-600">#{item}</span>
          </button>
        ))}
      </div>
    );
  }
);

HashtagList.displayName = "HashtagList";
