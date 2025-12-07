# Story 2.9: Global Search

Status: done

## Story

As a **member**,
I want to search across all community content,
So that I can find posts, members, spaces, courses, and events.

## Acceptance Criteria

1. **AC1: Command Palette Trigger** - Given I am logged in, when I press Cmd+K (Mac) or Ctrl+K (Windows) or click the search icon, then a command palette modal opens.

2. **AC2: Search Input with Debounce** - Given the command palette is open, when I type a search query, then results update as I type (debounced 300ms).

3. **AC3: Categorized Results** - Given I search for a query, when results appear, then they are organized by category: Posts (title and content matches), Members (name matches), Spaces (name and description matches), Courses (title matches), Events (title matches).

4. **AC4: Result Preview Text** - Given search results display, when I view each result, then each shows relevant preview text with the matching term highlighted.

5. **AC5: Result Navigation** - Given I click a search result, when the result is selected, then I navigate to that content and the palette closes.

6. **AC6: Keyboard Navigation** - Given the command palette is open, when I use keyboard navigation, then arrow keys move selection, Enter opens selected result, and Escape closes the palette.

7. **AC7: Empty State** - Given I search for a query with no matches, when results are empty, then I see "No results for [query]".

8. **AC8: Permission Filtering** - Given I search, when results are returned, then only content I have permission to view is included (respects space visibility, course visibility, etc.).

9. **AC9: Recent Searches** - Given I have previously searched, when I open the command palette empty, then I see my recent searches saved locally.

10. **AC10: Loading State** - Given I type a search query, when results are loading, then I see a loading indicator in the results area.

## Tasks / Subtasks

### Backend Implementation

- [x] **Task 1: Create Global Search Query** (AC: 2, 3, 4, 7, 8)
  - [x] 1.1 Create `convex/search/queries.ts` with `globalSearch` query:
    - Accept search query string and optional limit
    - Authenticate user and get profile
    - Search across posts (title, contentHtml - strip HTML for matching)
    - Search across users (name, bio) respecting visibility settings
    - Search across spaces (name, description) respecting visibility
    - Search across courses (title, description) respecting visibility
    - Search across events (title, description) - upcoming and past
    - Return categorized results with type, id, title, preview, and metadata
  - [x] 1.2 Create `convex/search/_validators.ts` with output validators:
    - `searchResultItem` for individual search results
    - `globalSearchOutput` for the full categorized response
  - [x] 1.3 Write unit tests for `globalSearch`:
    - Test returns posts matching query in title
    - Test returns posts matching query in content (HTML stripped)
    - Test returns members matching name (respects visibility)
    - Test returns spaces matching name/description (respects visibility)
    - Test returns courses matching title (respects visibility and status)
    - Test returns events matching title (includes upcoming events)
    - Test excludes deleted content from all categories
    - Test excludes content user cannot access
    - Test returns empty results for no matches
    - Test search is case-insensitive

- [x] **Task 2: Create Search Utility Functions** (AC: 3, 4, 8)
  - [x] 2.1 Create `convex/_lib/search.ts` with helper utilities:
    - `stripHtml(html: string): string` - Remove HTML tags for content searching
    - `highlightMatch(text: string, query: string): string` - Add highlight markers
    - `truncateWithContext(text: string, query: string, contextLength: number): string` - Extract preview around match
    - `normalizeQuery(query: string): string` - Lowercase, trim, normalize for matching
  - [x] 2.2 Write unit tests for search utilities

### Frontend Implementation

- [x] **Task 3: Install and Configure cmdk** (AC: 1, 6)
  - [x] 3.1 Install `cmdk` package (`pnpm add cmdk`)
  - [x] 3.2 Create `components/ui/command.tsx` - shadcn/ui style command component wrapping cmdk

- [x] **Task 4: Create CommandPalette Component** (AC: 1, 2, 3, 4, 5, 6, 7, 9, 10)
  - [x] 4.1 Create `components/layout/CommandPalette.tsx`:
    - Dialog-based command palette using cmdk
    - Keyboard shortcut listener for Cmd/Ctrl+K
    - Search input with placeholder "Search posts, members, spaces..."
    - Loading state while searching
    - Empty state when no results
    - Recent searches from localStorage when query is empty
  - [x] 4.2 Create `components/layout/SearchResultGroup.tsx`:
    - Render categorized result section (Posts, Members, etc.)
    - Each result shows: icon, title, preview with highlight, metadata
    - Group header with category name and count
  - [x] 4.3 Create `components/layout/SearchResultItem.tsx`:
    - Individual search result display
    - Click handler for navigation
    - Keyboard focus styling
    - Preview text with highlight
  - [x] 4.4 Implement keyboard navigation:
    - Arrow up/down to move selection
    - Enter to navigate to selected item
    - Escape to close palette

- [x] **Task 5: Implement Recent Searches** (AC: 9)
  - [x] 5.1 Create `hooks/useRecentSearches.ts`:
    - Load recent searches from localStorage
    - Add new search to history (max 5 recent)
    - Clear recent searches function
    - Key: `opentribe-recent-searches`
  - [x] 5.2 Display recent searches in empty state
  - [x] 5.3 Click recent search to populate query and execute search

- [x] **Task 6: Add Search Trigger Button** (AC: 1)
  - [x] 6.1 Update `components/layout/Header.tsx` or create `SearchButton.tsx`:
    - Search icon button in header
    - Click opens command palette
    - Show keyboard shortcut hint (Cmd/Ctrl+K)
  - [x] 6.2 Add global keyboard listener:
    - Listen for Cmd/Ctrl+K
    - Open command palette
    - Prevent default browser behavior

- [x] **Task 7: Integrate CommandPalette into App** (AC: All)
  - [x] 7.1 Add CommandPalette to root layout or community layout
  - [x] 7.2 Ensure palette is accessible from anywhere in the app
  - [x] 7.3 Test navigation from search results to:
    - Post detail page (`/posts/[postId]`)
    - Member profile page (`/members/[memberId]`)
    - Space page (`/spaces/[spaceId]`)
    - Course page (`/courses/[courseId]`)
    - Event page (`/events/[eventId]`)

- [x] **Task 8: Testing** (AC: All)
  - [x] 8.1 Unit tests for search query
  - [x] 8.2 Unit tests for search utility functions
  - [x] 8.3 Unit tests for useRecentSearches hook
  - [x] 8.4 Build succeeds with no TypeScript errors
  - [x] 8.5 All tests pass

## Dev Notes

### Architecture Requirements

**From ARCHITECTURE.md:**

- **Search Utility:** `convex/_lib/search.ts` for search utilities
- **Component Location:** `components/layout/CommandPalette.tsx`
- **FR24:** Members can search posts, comments, members, courses, and events
- **UX Pattern:** Command palette (Cmd+K) for global search

**Schema Fields for Search:**

```typescript
// Posts - search title and contentHtml (strip HTML)
posts: {
  title: v.optional(v.string()),
  content: v.string(), // Tiptap JSON
  contentHtml: v.string(), // Rendered HTML - strip for search
  deletedAt: v.optional(v.number()),
}

// Users - search name and bio
users: {
  name: v.optional(v.string()),
  bio: v.optional(v.string()),
  visibility: v.union(v.literal("public"), v.literal("private")),
}

// Spaces - search name and description
spaces: {
  name: v.string(),
  description: v.optional(v.string()),
  visibility: v.union(v.literal("public"), v.literal("members"), v.literal("paid")),
  deletedAt: v.optional(v.number()),
}

// Courses - search title and description
courses: {
  title: v.string(),
  description: v.optional(v.string()),
  visibility: v.union(v.literal("public"), v.literal("members"), v.literal("paid")),
  status: v.union(v.literal("draft"), v.literal("published")),
  deletedAt: v.optional(v.number()),
}

// Events - search title and description
events: {
  title: v.string(),
  description: v.optional(v.string()),
  deletedAt: v.optional(v.number()),
}
```

**From UX Design Spec:**

- **Command Palette Pattern:** Cmd/Ctrl+K for global search
- **UX:** Recent items first, keyboard navigation
- **Mobile:** Full-screen search experience
- **Keyboard Shortcuts:**
  - Cmd/Ctrl+K: Open palette
  - Arrow keys: Navigate results
  - Enter: Select result
  - Escape: Close palette

**From PRD:**

- FR24: Members can search posts, comments, members, courses, and events
- Performance: Search returns results in under 1 second

### Technical Specifications

**Global Search Query Pattern:**

```typescript
// convex/search/queries.ts
import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth } from "./_lib/permissions";
import { canViewSpace, canViewCourse } from "./_lib/permissions";
import { stripHtml, normalizeQuery, truncateWithContext } from "./_lib/search";
import { globalSearchOutput } from "./search/_validators";

const SEARCH_LIMIT_PER_CATEGORY = 5;

export const globalSearch = query({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
  },
  returns: globalSearchOutput,
  handler: async (ctx, args) => {
    const authUser = await requireAuth(ctx);
    const userProfile = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", authUser.email.toLowerCase()))
      .unique();

    if (!userProfile) {
      return { posts: [], members: [], spaces: [], courses: [], events: [] };
    }

    const searchQuery = normalizeQuery(args.query);
    if (!searchQuery || searchQuery.length < 2) {
      return { posts: [], members: [], spaces: [], courses: [], events: [] };
    }

    const limit = args.limit ?? SEARCH_LIMIT_PER_CATEGORY;

    // Search posts
    const allPosts = await ctx.db
      .query("posts")
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const matchingPosts = allPosts
      .filter((post) => {
        const titleMatch = post.title?.toLowerCase().includes(searchQuery);
        const contentMatch = stripHtml(post.contentHtml)
          .toLowerCase()
          .includes(searchQuery);
        return titleMatch || contentMatch;
      })
      .filter(
        async (post) => await canViewSpace(ctx, userProfile._id, post.spaceId)
      )
      .slice(0, limit)
      .map((post) => ({
        type: "post" as const,
        id: post._id,
        title: post.title || "Untitled Post",
        preview: truncateWithContext(
          stripHtml(post.contentHtml),
          searchQuery,
          100
        ),
        authorName: post.authorName,
        spaceId: post.spaceId,
        createdAt: post.createdAt,
      }));

    // Search members (users with public visibility or self)
    const allUsers = await ctx.db.query("users").collect();
    const matchingMembers = allUsers
      .filter((user) => {
        if (user._id === userProfile._id) return true; // Always show self
        if (user.visibility === "private") return false;
        const nameMatch = user.name?.toLowerCase().includes(searchQuery);
        const bioMatch = user.bio?.toLowerCase().includes(searchQuery);
        return nameMatch || bioMatch;
      })
      .slice(0, limit)
      .map((user) => ({
        type: "member" as const,
        id: user._id,
        title: user.name || "Unnamed Member",
        preview: user.bio
          ? truncateWithContext(user.bio, searchQuery, 100)
          : "",
        level: user.level,
        avatarStorageId: user.avatarStorageId,
      }));

    // Search spaces
    const allSpaces = await ctx.db
      .query("spaces")
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const matchingSpaces = [];
    for (const space of allSpaces) {
      if (!(await canViewSpace(ctx, userProfile._id, space._id))) continue;
      const nameMatch = space.name.toLowerCase().includes(searchQuery);
      const descMatch = space.description?.toLowerCase().includes(searchQuery);
      if (nameMatch || descMatch) {
        matchingSpaces.push({
          type: "space" as const,
          id: space._id,
          title: space.name,
          preview: space.description
            ? truncateWithContext(space.description, searchQuery, 100)
            : "",
          icon: space.icon,
        });
      }
      if (matchingSpaces.length >= limit) break;
    }

    // Search courses (published only, respecting visibility)
    const allCourses = await ctx.db
      .query("courses")
      .filter((q) =>
        q.and(
          q.eq(q.field("deletedAt"), undefined),
          q.eq(q.field("status"), "published")
        )
      )
      .collect();

    const matchingCourses = [];
    for (const course of allCourses) {
      if (!(await canViewCourse(ctx, userProfile._id, course._id))) continue;
      const titleMatch = course.title.toLowerCase().includes(searchQuery);
      const descMatch = course.description?.toLowerCase().includes(searchQuery);
      if (titleMatch || descMatch) {
        matchingCourses.push({
          type: "course" as const,
          id: course._id,
          title: course.title,
          preview: course.description
            ? truncateWithContext(course.description, searchQuery, 100)
            : "",
          enrollmentCount: course.enrollmentCount,
        });
      }
      if (matchingCourses.length >= limit) break;
    }

    // Search events (all, including past)
    const allEvents = await ctx.db
      .query("events")
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const matchingEvents = allEvents
      .filter((event) => {
        const titleMatch = event.title.toLowerCase().includes(searchQuery);
        const descMatch = event.description
          ?.toLowerCase()
          .includes(searchQuery);
        return titleMatch || descMatch;
      })
      .slice(0, limit)
      .map((event) => ({
        type: "event" as const,
        id: event._id,
        title: event.title,
        preview: event.description
          ? truncateWithContext(event.description, searchQuery, 100)
          : "",
        startTime: event.startTime,
        location: event.location,
      }));

    return {
      posts: matchingPosts,
      members: matchingMembers,
      spaces: matchingSpaces,
      courses: matchingCourses,
      events: matchingEvents,
    };
  },
});
```

**Search Validators:**

```typescript
// convex/search/_validators.ts
import { v } from "convex/values";

export const postSearchResult = v.object({
  type: v.literal("post"),
  id: v.id("posts"),
  title: v.string(),
  preview: v.string(),
  authorName: v.string(),
  spaceId: v.id("spaces"),
  createdAt: v.number(),
});

export const memberSearchResult = v.object({
  type: v.literal("member"),
  id: v.id("users"),
  title: v.string(),
  preview: v.string(),
  level: v.number(),
  avatarStorageId: v.optional(v.id("_storage")),
});

export const spaceSearchResult = v.object({
  type: v.literal("space"),
  id: v.id("spaces"),
  title: v.string(),
  preview: v.string(),
  icon: v.optional(v.string()),
});

export const courseSearchResult = v.object({
  type: v.literal("course"),
  id: v.id("courses"),
  title: v.string(),
  preview: v.string(),
  enrollmentCount: v.number(),
});

export const eventSearchResult = v.object({
  type: v.literal("event"),
  id: v.id("events"),
  title: v.string(),
  preview: v.string(),
  startTime: v.number(),
  location: v.optional(v.string()),
});

export const globalSearchOutput = v.object({
  posts: v.array(postSearchResult),
  members: v.array(memberSearchResult),
  spaces: v.array(spaceSearchResult),
  courses: v.array(courseSearchResult),
  events: v.array(eventSearchResult),
});
```

**Search Utility Functions:**

```typescript
// convex/_lib/search.ts

/**
 * Strip HTML tags from string for plain text search
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ") // Replace tags with space
    .replace(/&nbsp;/g, " ") // Replace &nbsp;
    .replace(/&amp;/g, "&") // Replace &amp;
    .replace(/&lt;/g, "<") // Replace &lt;
    .replace(/&gt;/g, ">") // Replace &gt;
    .replace(/\s+/g, " ") // Collapse whitespace
    .trim();
}

/**
 * Normalize search query for matching
 */
export function normalizeQuery(query: string): string {
  return query.toLowerCase().trim();
}

/**
 * Extract preview text centered around the first match
 */
export function truncateWithContext(
  text: string,
  query: string,
  contextLength: number = 100
): string {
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
  let end = Math.min(text.length, matchIndex + query.length + halfContext);

  // Adjust to word boundaries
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
```

**Command Palette Component Pattern (using cmdk):**

```typescript
// components/layout/CommandPalette.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useDebounce } from "@/hooks/useDebounce";
import { useRecentSearches } from "@/hooks/useRecentSearches";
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
  Search,
  Clock,
  Loader2
} from "lucide-react";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const router = useRouter();
  const { recentSearches, addRecentSearch, clearRecentSearches } = useRecentSearches();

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

  // Search query
  const results = useQuery(
    api.search.queries.globalSearch,
    debouncedSearch.length >= 2 ? { query: debouncedSearch } : "skip"
  );

  const isLoading = debouncedSearch.length >= 2 && results === undefined;

  const handleSelect = useCallback((type: string, id: string, title: string) => {
    // Add to recent searches
    addRecentSearch({ query: search, type, title });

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
  }, [search, router, addRecentSearch]);

  const handleRecentSearch = useCallback((query: string) => {
    setSearch(query);
  }, []);

  const hasResults = results && (
    results.posts.length > 0 ||
    results.members.length > 0 ||
    results.spaces.length > 0 ||
    results.courses.length > 0 ||
    results.events.length > 0
  );

  const showRecentSearches = !search && recentSearches.length > 0;

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Search posts, members, spaces, courses, events..."
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        {isLoading && (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        )}

        {!isLoading && search.length >= 2 && !hasResults && (
          <CommandEmpty>No results for "{search}"</CommandEmpty>
        )}

        {showRecentSearches && (
          <CommandGroup heading="Recent Searches">
            {recentSearches.map((recent, index) => (
              <CommandItem
                key={index}
                onSelect={() => handleRecentSearch(recent.query)}
              >
                <Clock className="mr-2 h-4 w-4" />
                <span>{recent.query}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {recent.type}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.posts.length > 0 && (
          <CommandGroup heading="Posts">
            {results.posts.map((post) => (
              <CommandItem
                key={post.id}
                onSelect={() => handleSelect("post", post.id, post.title)}
              >
                <FileText className="mr-2 h-4 w-4" />
                <div className="flex flex-col">
                  <span>{post.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {post.preview}
                  </span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.members.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Members">
              {results.members.map((member) => (
                <CommandItem
                  key={member.id}
                  onSelect={() => handleSelect("member", member.id, member.title)}
                >
                  <Users className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span>{member.title}</span>
                    <span className="text-xs text-muted-foreground">
                      Level {member.level}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {results?.spaces.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Spaces">
              {results.spaces.map((space) => (
                <CommandItem
                  key={space.id}
                  onSelect={() => handleSelect("space", space.id, space.title)}
                >
                  <Hash className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span>{space.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {space.preview}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {results?.courses.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Courses">
              {results.courses.map((course) => (
                <CommandItem
                  key={course.id}
                  onSelect={() => handleSelect("course", course.id, course.title)}
                >
                  <BookOpen className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span>{course.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {course.enrollmentCount} enrolled
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {results?.events.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Events">
              {results.events.map((event) => (
                <CommandItem
                  key={event.id}
                  onSelect={() => handleSelect("event", event.id, event.title)}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span>{event.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(event.startTime).toLocaleDateString()}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
```

**useRecentSearches Hook:**

```typescript
// hooks/useRecentSearches.ts
"use client";

import { useState, useCallback, useEffect } from "react";

interface RecentSearch {
  query: string;
  type: string;
  title: string;
}

const STORAGE_KEY = "opentribe-recent-searches";
const MAX_RECENT = 5;

export function useRecentSearches() {
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load recent searches:", e);
    }
  }, []);

  const addRecentSearch = useCallback((search: RecentSearch) => {
    setRecentSearches((prev) => {
      // Remove duplicates
      const filtered = prev.filter((s) => s.query !== search.query);
      // Add new search at start, limit to MAX_RECENT
      const updated = [search, ...filtered].slice(0, MAX_RECENT);
      // Save to localStorage
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save recent searches:", e);
      }
      return updated;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error("Failed to clear recent searches:", e);
    }
  }, []);

  return {
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
  };
}
```

### Existing Code References

**From Story 2-8 (Activity Feed):**

- Query pattern with authentication: `requireAuth(ctx)`, get userProfile by email
- Permission checking: `canViewSpace(ctx, userProfile._id, spaceId)`
- Pagination patterns (though search returns limited results, not paginated)

**From convex/\_lib/permissions.ts:**

```typescript
export async function canViewSpace(
  ctx: QueryCtx,
  userId: Id<"users">,
  spaceId: Id<"spaces">
): Promise<boolean>;
```

**Note:** May need to add `canViewCourse` helper if not already present.

**From PostCard Component:**

- Post display patterns for search result preview
- Author name, space name display

**From existing ui components:**

- `Dialog` component exists at `components/ui/dialog.tsx`
- Need to add `Command` component from shadcn/ui (uses cmdk)

**From hooks/useDebounce.ts:**

- If exists, reuse for search debounce
- If not, create: `export function useDebounce<T>(value: T, delay: number): T`

### Project Structure Notes

**Files to Create:**

- `convex/search/queries.ts` - Global search query
- `convex/search/_validators.ts` - Search result validators
- `convex/search/queries.test.ts` - Unit tests for search query
- `convex/_lib/search.ts` - Search utility functions
- `convex/_lib/search.test.ts` - Tests for search utilities
- `components/ui/command.tsx` - shadcn/ui Command component (from cmdk)
- `components/layout/CommandPalette.tsx` - Main command palette component
- `hooks/useRecentSearches.ts` - Recent searches localStorage hook
- `hooks/useDebounce.ts` - Debounce hook (if not exists)

**Files to Modify:**

- `app/(community)/layout.tsx` - Add CommandPalette to layout
- `components/layout/Header.tsx` or app-sidebar - Add search trigger button

**Dependencies to Install:**

- `cmdk` - Command menu library

### Previous Story Learnings (from Story 2-8)

1. **Query Pattern:** Use `requireAuth`, get userProfile by email, return empty on auth failure
2. **Permission Filtering:** Always check permissions before returning content
3. **Testing:** Use `convex-test` with `modules` from `test.setup.ts`
4. **Toast Notifications:** Use `sonner` for feedback
5. **Loading States:** Show skeletons/spinners during loading
6. **Real-time:** Convex reactive queries automatically update

### Anti-Patterns to Avoid

- Do NOT return content user cannot access (always permission check)
- Do NOT search without minimum query length (2+ characters)
- Do NOT block UI during search (use debounce + loading state)
- Do NOT store too many recent searches (limit to 5)
- Do NOT include deleted content in results
- Do NOT forget HTML stripping when searching post content
- Do NOT case-sensitive search (normalize query)
- Do NOT search draft courses (only published)
- Do NOT forget to close palette on navigation

### Testing Strategy

**Unit Tests (convex-test):**

- Test globalSearch returns posts matching title
- Test globalSearch returns posts matching content (HTML stripped)
- Test globalSearch returns members matching name (respects visibility)
- Test globalSearch excludes private members from other users
- Test globalSearch returns spaces matching name/description
- Test globalSearch excludes spaces user cannot access
- Test globalSearch returns only published courses
- Test globalSearch excludes courses user cannot access
- Test globalSearch returns events matching title
- Test globalSearch excludes deleted content
- Test globalSearch is case-insensitive
- Test globalSearch returns empty for short queries
- Test stripHtml correctly removes HTML tags
- Test truncateWithContext centers preview on match
- Test normalizeQuery handles various inputs

**Manual Testing Checklist:**

- [ ] Cmd/Ctrl+K opens command palette
- [ ] Search icon button opens command palette
- [ ] Typing updates results after 300ms debounce
- [ ] Results categorized by type (Posts, Members, Spaces, etc.)
- [ ] Clicking result navigates to correct page
- [ ] Arrow keys navigate results
- [ ] Enter selects highlighted result
- [ ] Escape closes palette
- [ ] "No results" shown for no matches
- [ ] Recent searches shown when query empty
- [ ] Recent search click populates query
- [ ] Loading indicator shown during search
- [ ] Private members not shown to other users
- [ ] Inaccessible spaces/courses not shown
- [ ] Deleted content not shown

### Performance Considerations

- **Debounce:** 300ms debounce to reduce query frequency
- **Minimum Query Length:** Require 2+ characters before searching
- **Result Limits:** Cap results per category (5 per type)
- **HTML Stripping:** Done server-side, cached if possible
- **Index Usage:** Use existing indexes where possible

### Security Considerations

- **Permission Filtering:** All results filtered by user permissions
- **Visibility Checks:** Private users, members-only spaces, paid courses
- **Deleted Content:** Always exclude deleted content
- **User Context:** All queries require authentication

### References

- [Source: docs/prd.md#FR24] - Members can search posts, comments, members, courses, events
- [Source: docs/epics.md#Story-2.9] - Story requirements
- [Source: docs/ARCHITECTURE.md#Frontend-Architecture] - Command palette pattern
- [Source: docs/ARCHITECTURE.md#Search] - Search utility location
- [Source: docs/ux-design-specification.md#Command-Palette] - UX pattern
- [Source: convex/schema.ts] - All searchable table structures
- [Source: convex/_lib/permissions.ts] - Permission checking utilities
- [Source: docs/sprint-artifacts/2-8-activity-feed-aggregation.md] - Previous story patterns

## Dev Agent Record

### Context Reference

This story is the ninth and final story in Epic 2: Community Spaces & Content. It depends on:

- Story 2-1 (Space Management for Admins) - Created spaces
- Story 2-2 (Space Navigation Sidebar) - Created space routes
- Story 2-3 (Rich Text Post Composer) - Created posts
- Story 2-4 (Post Display and Engagement) - Created post display
- Story 2-8 (Activity Feed Aggregation) - Established permission patterns

This story completes Epic 2 by adding global search across all community content via a command palette interface.

### Agent Model Used

{{agent_model_name_version}}

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Date       | Change                                   | Author                                  |
| ---------- | ---------------------------------------- | --------------------------------------- |
| 2025-12-05 | Story created with comprehensive context | Claude Opus 4.5 (create-story workflow) |
