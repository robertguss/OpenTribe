"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useQuery } from "convex/react";
import { useInView } from "react-intersection-observer";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { PostCard } from "./PostCard";
import { NewPostsBanner } from "./NewPostsBanner";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageCircle, Loader2 } from "lucide-react";

// Helper to compare user IDs
function isOwnPost(
  postAuthorId: Id<"users">,
  currentUserId: Id<"users"> | undefined
): boolean {
  return !!currentUserId && postAuthorId === currentUserId;
}

// Post type from the enhanced query
interface EnhancedPost {
  _id: Id<"posts">;
  _creationTime: number;
  spaceId: Id<"spaces">;
  authorId: Id<"users">;
  authorName: string;
  authorAvatar?: string;
  authorLevel: number;
  title?: string;
  content: string;
  contentHtml: string;
  mediaIds?: Id<"_storage">[];
  likeCount: number;
  commentCount: number;
  pinnedAt?: number;
  editedAt?: number;
  createdAt: number;
  hasLiked: boolean;
}

interface PostListProps {
  spaceId: Id<"spaces">;
}

export function PostList({ spaceId }: PostListProps) {
  // Pagination state
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [loadedCursors, setLoadedCursors] = useState<Set<string>>(
    new Set(["initial"])
  );
  const [allPosts, setAllPosts] = useState<EnhancedPost[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pendingCursorRef = useRef<string | null>(null);

  const result = useQuery(api.posts.queries.listPostsBySpaceEnhanced, {
    spaceId,
    limit: 20,
    cursor,
  });

  // Get current user profile to determine post ownership and moderation rights
  const currentUser = useQuery(api.members.queries.getMyProfile, {});

  // Check if current user is a moderator or admin
  const isModerator =
    currentUser?.role === "admin" || currentUser?.role === "moderator";

  // Refs to hold latest values for use in intersection observer callback
  const resultRef = useRef(result);
  const isLoadingMoreRef = useRef(isLoadingMore);
  const loadedCursorsRef = useRef(loadedCursors);

  // Sync refs with latest values via effect
  useEffect(() => {
    resultRef.current = result;
    isLoadingMoreRef.current = isLoadingMore;
    loadedCursorsRef.current = loadedCursors;
  });

  // Infinite scroll detection with direct callback
  const { ref: loadMoreRef } = useInView({
    threshold: 0,
    rootMargin: "200px",
    onChange: (inViewNow) => {
      const currentResult = resultRef.current;
      const currentIsLoadingMore = isLoadingMoreRef.current;
      const currentLoadedCursors = loadedCursorsRef.current;

      if (
        inViewNow &&
        currentResult?.hasMore &&
        !currentIsLoadingMore &&
        currentResult.nextCursor &&
        !currentLoadedCursors.has(currentResult.nextCursor)
      ) {
        setIsLoadingMore(true);
        pendingCursorRef.current = currentResult.nextCursor;
        setCursor(currentResult.nextCursor);
        setLoadedCursors(
          (prev) => new Set([...prev, currentResult.nextCursor!])
        );
      }
    },
  });

  // Track post IDs to detect new posts
  const previousPostIdsRef = useRef<Set<string>>(new Set());
  const [newPostCount, setNewPostCount] = useState(0);
  const [isAtTop, setIsAtTop] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  // Track the first page's newest post ID to detect new posts arriving
  const firstPageNewestPostIdRef = useRef<string | null>(null);

  // Detect scroll position to show new posts banner only when scrolled
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const atTop = scrollTop < 100;
      setIsAtTop(atTop);
      // Reset new post count when scrolled to top
      if (atTop) {
        setNewPostCount(0);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Process results - handles both initial load and pagination
  useEffect(() => {
    if (result?.posts) {
      setAllPosts((prev) => {
        // If this is the first page (no cursor), replace all posts
        if (!cursor) {
          // Track the newest post ID for new posts detection
          if (result.posts.length > 0) {
            const newestId = result.posts[0]._id as string;
            // Detect new posts: if we had a previous newest and it's different
            if (
              firstPageNewestPostIdRef.current &&
              firstPageNewestPostIdRef.current !== newestId &&
              !isAtTop
            ) {
              // Count how many posts are newer than our previous newest
              const prevNewestIdx = result.posts.findIndex(
                (p) => p._id === firstPageNewestPostIdRef.current
              );
              if (prevNewestIdx > 0) {
                setNewPostCount(prevNewestIdx);
              }
            }
            firstPageNewestPostIdRef.current = newestId;
          }
          return result.posts as EnhancedPost[];
        }

        // For pagination, merge with existing posts, updating any that changed
        const existingMap = new Map(prev.map((p) => [p._id as string, p]));

        // Update existing posts and add new ones
        for (const post of result.posts) {
          existingMap.set(post._id as string, post as EnhancedPost);
        }

        // Convert back to array - maintain order with pinned first, then by createdAt DESC
        const merged = Array.from(existingMap.values());
        merged.sort((a, b) => {
          // Pinned posts first
          if (a.pinnedAt && !b.pinnedAt) return -1;
          if (!a.pinnedAt && b.pinnedAt) return 1;
          if (a.pinnedAt && b.pinnedAt) return b.pinnedAt - a.pinnedAt;
          // Then by createdAt DESC
          return b.createdAt - a.createdAt;
        });

        return merged;
      });
      setIsLoadingMore(false);
    }
  }, [result?.posts, cursor, isAtTop]);

  // Calculate new posts count based on changes - derive from data
  const currentIds = useMemo(
    () => new Set(allPosts.map((p) => p._id as string)),
    [allPosts]
  );

  // Update previous post IDs ref
  useEffect(() => {
    previousPostIdsRef.current = currentIds;
  }, [currentIds]);

  // Handle showing new posts (scroll to top)
  const handleShowNewPosts = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setNewPostCount(0);
  }, []);

  // Loading state (initial load)
  if (result === undefined && allPosts.length === 0) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-lg border p-4">
            <div className="flex items-start gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1">
                <Skeleton className="mb-2 h-4 w-32" />
                <Skeleton className="mb-1 h-4 w-full" />
                <Skeleton className="mb-1 h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Empty state
  if (allPosts.length === 0 && result?.posts?.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <MessageCircle className="text-muted-foreground mb-4 h-12 w-12 opacity-50" />
        <h2 className="mb-2 text-lg font-medium">No posts yet</h2>
        <p className="text-muted-foreground max-w-md text-sm">
          Be the first to start a conversation in this space.
        </p>
      </div>
    );
  }

  return (
    <div ref={listRef} className="relative space-y-4">
      {/* New posts banner */}
      {!isAtTop && newPostCount > 0 && (
        <NewPostsBanner
          newPostCount={newPostCount}
          onShowNewPosts={handleShowNewPosts}
        />
      )}

      {/* Posts list */}
      {allPosts.map((post) => (
        <PostCard
          key={post._id}
          post={post}
          isOwn={isOwnPost(post.authorId, currentUser?._id)}
          isModerator={isModerator}
        />
      ))}

      {/* Load more trigger / loading indicator */}
      {result?.hasMore && (
        <div ref={loadMoreRef} className="flex justify-center py-4">
          {isLoadingMore && (
            <div className="text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Loading more posts...</span>
            </div>
          )}
        </div>
      )}

      {/* End of posts */}
      {!result?.hasMore && allPosts.length > 0 && (
        <div className="py-4 text-center">
          <p className="text-muted-foreground text-sm">
            You&apos;ve reached the end of the posts
          </p>
        </div>
      )}
    </div>
  );
}
