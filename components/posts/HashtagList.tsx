"use client";

import { forwardRef, useImperativeHandle, useState, useCallback } from "react";
import { Hash, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HashtagListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

/**
 * Hashtag item with metadata
 */
export interface HashtagItem {
  name: string;
  usageCount: number;
  isNew: boolean;
}

interface HashtagListProps {
  items: HashtagItem[];
  command: (props: HashtagItem) => void;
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
          props.command(item);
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
      <div className="bg-popover text-popover-foreground z-50 min-w-[200px] overflow-hidden rounded-md border p-1 shadow-md">
        {props.items.map((item, index) => (
          <button
            key={item.isNew ? `new-${item.name}` : item.name}
            className={cn(
              "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition-colors outline-none",
              index === validIndex
                ? "bg-accent text-accent-foreground"
                : "hover:bg-accent hover:text-accent-foreground"
            )}
            onMouseDown={(e) => {
              e.preventDefault(); // Prevent focus loss from editor
              e.stopPropagation(); // Stop event bubbling
              selectItem(index);
            }}
            type="button"
          >
            {item.isNew ? (
              <>
                <Plus className="h-4 w-4 text-green-600" />
                <span className="text-muted-foreground">Create</span>
                <span className="font-medium text-green-600">#{item.name}</span>
              </>
            ) : (
              <>
                <Hash className="h-4 w-4 text-blue-500" />
                <span className="font-medium text-blue-600">#{item.name}</span>
                {item.usageCount > 0 && (
                  <span className="text-muted-foreground ml-auto text-xs">
                    {item.usageCount} {item.usageCount === 1 ? "post" : "posts"}
                  </span>
                )}
              </>
            )}
          </button>
        ))}
      </div>
    );
  }
);

HashtagList.displayName = "HashtagList";
