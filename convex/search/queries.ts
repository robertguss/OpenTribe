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

    // Get all spaces for visibility checking and lookup
    const allSpaces = await ctx.db.query("spaces").collect();

    // Build space lookup and accessible spaces set
    const spaceLookup = new Map(
      allSpaces.map((s) => [s._id as string, { name: s.name, icon: s.icon }])
    );
    const accessibleSpaceIds = new Set<string>();

    for (const space of allSpaces) {
      if (
        !space.deletedAt &&
        (await canViewSpace(ctx, userProfile._id, space._id))
      ) {
        accessibleSpaceIds.add(space._id as string);
      }
    }

    // Search posts
    const allPosts = await ctx.db
      .query("posts")
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const matchingPosts = allPosts
      .filter((post) => {
        // Must be in accessible space
        if (!accessibleSpaceIds.has(post.spaceId as string)) return false;

        // Match title or content
        const titleMatch = textContainsQuery(post.title, searchQuery);
        const contentText = stripHtml(post.contentHtml);
        const contentMatch = textContainsQuery(contentText, searchQuery);
        return titleMatch || contentMatch;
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

    // Search members (users with public visibility or self)
    const allUsers = await ctx.db.query("users").collect();

    const matchingMembers = allUsers
      .filter((user) => {
        // Always show self
        if (user._id === userProfile._id) {
          const nameMatch = textContainsQuery(user.name, searchQuery);
          const bioMatch = textContainsQuery(user.bio, searchQuery);
          return nameMatch || bioMatch;
        }

        // Skip private users for others
        if (user.visibility === "private") return false;

        // Match name or bio
        const nameMatch = textContainsQuery(user.name, searchQuery);
        const bioMatch = textContainsQuery(user.bio, searchQuery);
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
    const allCourses = await ctx.db
      .query("courses")
      .filter((q) =>
        q.and(
          q.eq(q.field("deletedAt"), undefined),
          q.eq(q.field("status"), "published")
        )
      )
      .collect();

    const matchingCourses: Array<{
      type: "course";
      id: Id<"courses">;
      title: string;
      preview: string;
      enrollmentCount: number;
    }> = [];

    for (const course of allCourses) {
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

    // Search events (all non-deleted)
    const allEvents = await ctx.db
      .query("events")
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const matchingEvents = allEvents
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
