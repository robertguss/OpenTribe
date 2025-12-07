"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useRecentSearches,
  type RecentSearch,
} from "@/hooks/useRecentSearches";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  FileText,
  Users,
  Hash,
  BookOpen,
  Calendar,
  Clock,
  Loader2,
} from "lucide-react";

/**
 * Global Command Palette Component
 *
 * Provides unified search across all community content:
 * - Posts (title and content)
 * - Members (name and bio)
 * - Spaces (name and description)
 * - Courses (title and description)
 * - Events (title and description)
 *
 * Features:
 * - Cmd/Ctrl+K keyboard shortcut
 * - 300ms debounced search
 * - Categorized results
 * - Keyboard navigation
 * - Recent searches
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const router = useRouter();
  const { recentSearches, addRecentSearch, isLoaded } = useRecentSearches();

  // Global keyboard shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Handler for dialog open state changes
  const handleOpenChange = useCallback((isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setSearch("");
    }
  }, []);

  // Search query - only execute when debounced search has 2+ characters
  const results = useQuery(
    api.search.queries.globalSearch,
    debouncedSearch.length >= 2 ? { query: debouncedSearch } : "skip"
  );

  const isLoading = debouncedSearch.length >= 2 && results === undefined;

  const handleSelect = useCallback(
    (type: string, id: string, title: string) => {
      // Add to recent searches
      if (search.trim()) {
        addRecentSearch({ query: search.trim(), type, title });
      }

      // Navigate based on type
      switch (type) {
        case "post":
          router.push(`/posts/${id}`);
          break;
        case "member":
          router.push(`/members/${id}`);
          break;
        case "space":
          router.push(`/spaces/${id}`);
          break;
        case "course":
          router.push(`/courses/${id}`);
          break;
        case "event":
          router.push(`/events/${id}`);
          break;
      }

      setOpen(false);
      setSearch("");
    },
    [search, router, addRecentSearch]
  );

  const handleRecentSearch = useCallback((recent: RecentSearch) => {
    setSearch(recent.query);
  }, []);

  const hasResults =
    results &&
    (results.posts.length > 0 ||
      results.members.length > 0 ||
      results.spaces.length > 0 ||
      results.courses.length > 0 ||
      results.events.length > 0);

  const showRecentSearches = !search && isLoaded && recentSearches.length > 0;
  const showNoResults =
    !isLoading && debouncedSearch.length >= 2 && !hasResults;

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange}>
      <CommandInput
        placeholder="Search posts, members, spaces, courses, events..."
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
            <span className="text-muted-foreground ml-2 text-sm">
              Searching...
            </span>
          </div>
        )}

        {/* Empty State */}
        {showNoResults && (
          <CommandEmpty>
            No results for &quot;{debouncedSearch}&quot;
          </CommandEmpty>
        )}

        {/* Recent Searches */}
        {showRecentSearches && (
          <CommandGroup heading="Recent Searches">
            {recentSearches.map((recent, index) => (
              <CommandItem
                key={`recent-${index}`}
                onSelect={() => handleRecentSearch(recent)}
              >
                <Clock className="text-muted-foreground mr-2 h-4 w-4" />
                <span>{recent.query}</span>
                <span className="text-muted-foreground ml-auto text-xs">
                  {recent.type}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Posts */}
        {results?.posts && results.posts.length > 0 && (
          <CommandGroup heading="Posts">
            {results.posts.map((post) => (
              <CommandItem
                key={post.id}
                onSelect={() => handleSelect("post", post.id, post.title)}
              >
                <FileText className="text-muted-foreground mr-2 h-4 w-4" />
                <div className="flex flex-col overflow-hidden">
                  <span className="truncate font-medium">{post.title}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {post.preview}
                  </span>
                </div>
                <span className="text-muted-foreground ml-auto shrink-0 text-xs">
                  in {post.spaceName}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Members */}
        {results?.members && results.members.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Members">
              {results.members.map((member) => (
                <CommandItem
                  key={member.id}
                  onSelect={() =>
                    handleSelect("member", member.id, member.title)
                  }
                >
                  <Users className="text-muted-foreground mr-2 h-4 w-4" />
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate font-medium">{member.title}</span>
                    {member.preview && (
                      <span className="text-muted-foreground truncate text-xs">
                        {member.preview}
                      </span>
                    )}
                  </div>
                  <span className="text-muted-foreground ml-auto shrink-0 text-xs">
                    Level {member.level}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Spaces */}
        {results?.spaces && results.spaces.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Spaces">
              {results.spaces.map((space) => (
                <CommandItem
                  key={space.id}
                  onSelect={() => handleSelect("space", space.id, space.title)}
                >
                  <Hash className="text-muted-foreground mr-2 h-4 w-4" />
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate font-medium">
                      {space.icon && <span className="mr-1">{space.icon}</span>}
                      {space.title}
                    </span>
                    {space.preview && (
                      <span className="text-muted-foreground truncate text-xs">
                        {space.preview}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Courses */}
        {results?.courses && results.courses.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Courses">
              {results.courses.map((course) => (
                <CommandItem
                  key={course.id}
                  onSelect={() =>
                    handleSelect("course", course.id, course.title)
                  }
                >
                  <BookOpen className="text-muted-foreground mr-2 h-4 w-4" />
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate font-medium">{course.title}</span>
                    {course.preview && (
                      <span className="text-muted-foreground truncate text-xs">
                        {course.preview}
                      </span>
                    )}
                  </div>
                  <span className="text-muted-foreground ml-auto shrink-0 text-xs">
                    {course.enrollmentCount} enrolled
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Events */}
        {results?.events && results.events.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Events">
              {results.events.map((event) => (
                <CommandItem
                  key={event.id}
                  onSelect={() => handleSelect("event", event.id, event.title)}
                >
                  <Calendar className="text-muted-foreground mr-2 h-4 w-4" />
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate font-medium">{event.title}</span>
                    {event.preview && (
                      <span className="text-muted-foreground truncate text-xs">
                        {event.preview}
                      </span>
                    )}
                  </div>
                  <span className="text-muted-foreground ml-auto shrink-0 text-xs">
                    {new Date(event.startTime).toLocaleDateString()}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Hint when palette is empty and no search */}
        {!search && !showRecentSearches && isLoaded && (
          <div className="text-muted-foreground py-6 text-center text-sm">
            Type to search posts, members, spaces, courses, and events
          </div>
        )}
      </CommandList>
    </CommandDialog>
  );
}

/**
 * Hook to open the command palette programmatically
 */
export function useCommandPalette() {
  const openCommandPalette = useCallback(() => {
    // Dispatch a keyboard event to trigger the command palette
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  }, []);

  return { openCommandPalette };
}
