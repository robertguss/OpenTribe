/**
 * Global Search Queries
 *
 * Provides unified search across all community content:
 * - Posts (title and content)
 * - Members (name and bio)
 * - Spaces (name and description)
 * - Courses (title and description)
 * - Events (title and description)
 *
 * All results respect user permissions and visibility settings.
 */

import { v } from "convex/values";
import { query, type QueryCtx } from "../_generated/server";
import { requireAuth, canViewSpace } from "../_lib/permissions";
import {
  stripHtml,
  normalizeQuery,
  truncateWithContext,
  textContainsQuery,
} from "../_lib/search";
import { globalSearchOutput } from "./_validators";
import type { Id } from "../_generated/dataModel";

// =============================================================================
// Constants
// =============================================================================

/**
 * Default number of results per category.
 */
const DEFAULT_LIMIT_PER_CATEGORY = 5;

/**
 * Minimum query length required to perform search.
 */
const MIN_QUERY_LENGTH = 2;

/**
 * Over-fetch multiplier for filtering operations.
 *
 * When fetching results that require post-fetch filtering (e.g., visibility checks),
 * we fetch more than the limit to account for filtered-out results. This is a
 * trade-off between efficiency and completeness:
 * - Too low: May return fewer results than the limit
 * - Too high: Wastes bandwidth and processing time
 *
 * TODO: Consider implementing cursor-based pagination that continues fetching
 * until the limit is met, rather than using fixed multipliers. This would provide
 * more consistent result counts at the cost of potentially more round trips.
 */
const OVER_FETCH_MULTIPLIER = 3;

// =============================================================================
// Queries
// =============================================================================

/**
 * Search across all content types.
 *
 * Searches posts, members, spaces, courses, and events.
 * Results are filtered based on user permissions:
 * - Posts: Only from accessible spaces
 * - Members: Only public profiles (or self)
 * - Spaces: Only accessible spaces
 * - Courses: Only published and accessible courses
 * - Events: All non-deleted events
 *
 * @param query - Search query string (min 2 characters)
 * @param limit - Max results per category (default 5)
 * @returns Categorized search results
 */
export const globalSearch = query({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
  },
  returns: globalSearchOutput,
  handler: async (ctx, args) => {
    // Authenticate user
    const authUser = await requireAuth(ctx);

    // Get user profile
    const userProfile = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", authUser.email.toLowerCase()))
      .unique();

    // Return empty results if no profile
    if (!userProfile) {
      return { posts: [], members: [], spaces: [], courses: [], events: [] };
    }

    // Normalize and validate query
    const searchQuery = normalizeQuery(args.query);
    if (!searchQuery || searchQuery.length < MIN_QUERY_LENGTH) {
      return { posts: [], members: [], spaces: [], courses: [], events: [] };
    }

    const limit = args.limit ?? DEFAULT_LIMIT_PER_CATEGORY;

    // Get only non-deleted spaces for visibility checking and lookup
    const allSpaces = await ctx.db
      .query("spaces")
      .withIndex("by_deletedAt", (q) => q.eq("deletedAt", undefined))
      .collect();

    // Build space lookup and accessible spaces set
    const spaceLookup = new Map(
      allSpaces.map((s) => [s._id as string, { name: s.name, icon: s.icon }])
    );

    // Batch check space visibility using Promise.all for parallelism
    const spaceVisibilityChecks = await Promise.all(
      allSpaces.map(async (space) => ({
        spaceId: space._id as string,
        canView: await canViewSpace(ctx, userProfile._id, space._id),
      }))
    );
    const accessibleSpaceIds = new Set(
      spaceVisibilityChecks.filter((s) => s.canView).map((s) => s.spaceId)
    );

    // Search posts using full-text search index
    // Note: Search index requires at least one search term
    let matchingPosts: Array<{
      type: "post";
      id: Id<"posts">;
      title: string;
      preview: string;
      authorName: string;
      spaceId: Id<"spaces">;
      spaceName: string;
      createdAt: number;
    }> = [];

    try {
      // Use search index for content matching
      const searchResults = await ctx.db
        .query("posts")
        .withSearchIndex("search_content", (q) =>
          q.search("contentHtml", searchQuery)
        )
        .take(limit * OVER_FETCH_MULTIPLIER);

      matchingPosts = searchResults
        .filter((post) => {
          // Must not be deleted and must be in accessible space
          if (post.deletedAt) return false;
          if (!accessibleSpaceIds.has(post.spaceId as string)) return false;
          return true;
        })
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
          spaceName:
            spaceLookup.get(post.spaceId as string)?.name ?? "Unknown Space",
          createdAt: post.createdAt,
        }));

      // If search index didn't find enough, also check titles (not indexed)
      if (matchingPosts.length < limit) {
        const titleMatches = await ctx.db
          .query("posts")
          .withIndex("by_deletedAt_and_createdAt", (q) =>
            q.eq("deletedAt", undefined)
          )
          .order("desc")
          .take(200); // Reasonable limit for title scanning

        const additionalPosts = titleMatches
          .filter((post) => {
            if (!accessibleSpaceIds.has(post.spaceId as string)) return false;
            // Only add if not already in results and title matches
            if (matchingPosts.some((p) => p.id === post._id)) return false;
            return textContainsQuery(post.title, searchQuery);
          })
          .slice(0, limit - matchingPosts.length)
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
            spaceName:
              spaceLookup.get(post.spaceId as string)?.name ?? "Unknown Space",
            createdAt: post.createdAt,
          }));

        matchingPosts = [...matchingPosts, ...additionalPosts];
      }
    } catch (error) {
      console.error("[globalSearch] Error searching posts:", error);
    }

    // Search members using full-text search index
    let matchingMembers: Array<{
      type: "member";
      id: Id<"users">;
      title: string;
      preview: string;
      level: number;
      avatarStorageId?: Id<"_storage">;
    }> = [];

    try {
      // Use search index for name matching (public users only)
      const searchResults = await ctx.db
        .query("users")
        .withSearchIndex("search_name", (q) =>
          q.search("name", searchQuery).eq("visibility", "public")
        )
        .take(limit * 2);

      matchingMembers = searchResults.slice(0, limit).map((user) => ({
        type: "member" as const,
        id: user._id,
        title: user.name || "Unnamed Member",
        preview: user.bio
          ? truncateWithContext(user.bio, searchQuery, 100)
          : "",
        level: user.level,
        avatarStorageId: user.avatarStorageId,
      }));

      // Also check if current user matches (always show self)
      if (
        textContainsQuery(userProfile.name, searchQuery) ||
        textContainsQuery(userProfile.bio, searchQuery)
      ) {
        const selfInResults = matchingMembers.some(
          (m) => m.id === userProfile._id
        );
        if (!selfInResults) {
          matchingMembers.unshift({
            type: "member" as const,
            id: userProfile._id,
            title: userProfile.name || "Unnamed Member",
            preview: userProfile.bio
              ? truncateWithContext(userProfile.bio, searchQuery, 100)
              : "",
            level: userProfile.level,
            avatarStorageId: userProfile.avatarStorageId,
          });
          // Keep within limit
          if (matchingMembers.length > limit) {
            matchingMembers = matchingMembers.slice(0, limit);
          }
        }
      }

      // Also search bio for users (not indexed, but limit scan)
      if (matchingMembers.length < limit) {
        const bioSearchUsers = await ctx.db
          .query("users")
          .filter((q) => q.eq(q.field("visibility"), "public"))
          .take(100);

        const bioMatches = bioSearchUsers
          .filter((user) => {
            if (matchingMembers.some((m) => m.id === user._id)) return false;
            return textContainsQuery(user.bio, searchQuery);
          })
          .slice(0, limit - matchingMembers.length)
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

        matchingMembers = [...matchingMembers, ...bioMatches];
      }
    } catch (error) {
      console.error("[globalSearch] Error searching members:", error);
    }

    // Search spaces (only accessible)
    const matchingSpaces = allSpaces
      .filter((space) => {
        if (space.deletedAt) return false;
        if (!accessibleSpaceIds.has(space._id as string)) return false;

        const nameMatch = textContainsQuery(space.name, searchQuery);
        const descMatch = textContainsQuery(space.description, searchQuery);
        return nameMatch || descMatch;
      })
      .slice(0, limit)
      .map((space) => ({
        type: "space" as const,
        id: space._id,
        title: space.name,
        preview: space.description
          ? truncateWithContext(space.description, searchQuery, 100)
          : "",
        icon: space.icon,
      }));

    // Search courses (published only, respecting visibility)
    // Use take() to limit scan instead of collect()
    const matchingCourses: Array<{
      type: "course";
      id: Id<"courses">;
      title: string;
      preview: string;
      enrollmentCount: number;
    }> = [];

    try {
      const courseCandidates = await ctx.db
        .query("courses")
        .withIndex("by_status_and_deletedAt", (q) =>
          q.eq("status", "published").eq("deletedAt", undefined)
        )
        .take(limit * OVER_FETCH_MULTIPLIER);

      for (const course of courseCandidates) {
        if (matchingCourses.length >= limit) break;

        // Check course visibility
        const canView = await canViewCourse(
          ctx,
          userProfile._id,
          course,
          userProfile.role
        );
        if (!canView) continue;

        const titleMatch = textContainsQuery(course.title, searchQuery);
        const descMatch = textContainsQuery(course.description, searchQuery);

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
      }
    } catch (error) {
      console.error("[globalSearch] Error searching courses:", error);
    }

    // Search events (all non-deleted)
    // Use take() to limit scan instead of collect()
    let matchingEvents: Array<{
      type: "event";
      id: Id<"events">;
      title: string;
      preview: string;
      startTime: number;
      location?: string;
    }> = [];

    try {
      const eventCandidates = await ctx.db
        .query("events")
        .withIndex("by_deletedAt_and_startTime", (q) =>
          q.eq("deletedAt", undefined)
        )
        .order("desc")
        .take(limit * OVER_FETCH_MULTIPLIER);

      matchingEvents = eventCandidates
        .filter((event) => {
          const titleMatch = textContainsQuery(event.title, searchQuery);
          const descMatch = textContainsQuery(event.description, searchQuery);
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
    } catch (error) {
      console.error("[globalSearch] Error searching events:", error);
    }

    return {
      posts: matchingPosts,
      members: matchingMembers,
      spaces: matchingSpaces,
      courses: matchingCourses,
      events: matchingEvents,
    };
  },
});

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Check if a user can view a course based on visibility settings.
 *
 * Visibility rules:
 * - "public": Anyone can view
 * - "members": Any logged-in member can view
 * - "paid": Only members with matching tier can view
 * - Admins and moderators can always view
 */
async function canViewCourse(
  ctx: QueryCtx,
  userId: Id<"users">,
  course: {
    visibility: "public" | "members" | "paid";
    requiredTier?: string;
  },
  userRole: "admin" | "moderator" | "member"
): Promise<boolean> {
  // Public courses are visible to everyone
  if (course.visibility === "public") {
    return true;
  }

  // Admins and moderators can always view
  if (userRole === "admin" || userRole === "moderator") {
    return true;
  }

  // Members-only courses
  if (course.visibility === "members") {
    return true;
  }

  // Paid courses require matching tier
  if (course.visibility === "paid") {
    if (!course.requiredTier) {
      return true;
    }

    const membership = await ctx.db
      .query("memberships")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    if (!membership) {
      return false;
    }

    if (membership.status !== "active" && membership.status !== "trialing") {
      return false;
    }

    return membership.tier === course.requiredTier;
  }

  return false;
}
