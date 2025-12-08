/**
 * Member Queries
 *
 * Read operations for user profiles in the OpenTribe platform.
 */

import { query } from "../_generated/server";
import { v } from "convex/values";
import { requireAuth, hasRole } from "../_lib/permissions";

// Shared user profile validator
const userProfileValidator = v.object({
  _id: v.id("users"),
  _creationTime: v.number(),
  email: v.string(),
  name: v.optional(v.string()),
  bio: v.optional(v.string()),
  avatarStorageId: v.optional(v.id("_storage")),
  visibility: v.union(v.literal("public"), v.literal("private")),
  role: v.union(
    v.literal("admin"),
    v.literal("moderator"),
    v.literal("member")
  ),
  points: v.number(),
  level: v.number(),
  notificationPrefs: v.optional(
    v.object({
      emailComments: v.boolean(),
      emailReplies: v.boolean(),
      emailFollowers: v.boolean(),
      emailEvents: v.boolean(),
      emailCourses: v.boolean(),
      emailDMs: v.boolean(),
      digestFrequency: v.union(
        v.literal("immediate"),
        v.literal("daily"),
        v.literal("weekly"),
        v.literal("off")
      ),
    })
  ),
  createdAt: v.number(),
  updatedAt: v.number(),
});

/**
 * Require admin authentication server-side.
 *
 * Verifies the user is both authenticated and has admin role.
 * Used for server-side admin route protection.
 *
 * @returns The admin user profile
 * @throws ConvexError if not authenticated or not an admin
 */
export const requireAdminAuth = query({
  args: {},
  returns: v.union(userProfileValidator, v.null()),
  handler: async (ctx) => {
    const authUser = await requireAuth(ctx);

    // Lookup user profile by email
    const profile = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", authUser.email.toLowerCase()))
      .unique();

    // No profile found
    if (!profile) {
      return null;
    }

    // Check admin role
    if (!hasRole(profile.role, "admin")) {
      return null;
    }

    return profile;
  },
});

/**
 * Get the current user's profile.
 *
 * Requires authentication. Returns the profile for the logged-in user.
 *
 * @returns The user profile or null if profile not yet created
 * @throws ConvexError if not authenticated
 */
export const getMyProfile = query({
  args: {},
  returns: v.union(userProfileValidator, v.null()),
  handler: async (ctx) => {
    const authUser = await requireAuth(ctx);

    // Lookup user profile by email
    const profile = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", authUser.email.toLowerCase()))
      .unique();

    return profile;
  },
});

/**
 * Get avatar URL from storage ID.
 *
 * Converts a Convex storage ID to a public URL.
 *
 * @param storageId - The storage ID of the avatar
 * @returns The URL string or null if not found
 */
export const getAvatarUrl = query({
  args: { storageId: v.id("_storage") },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    await requireAuth(ctx);
    return await ctx.storage.getUrl(args.storageId);
  },
});

/**
 * Get a user profile by email address.
 *
 * Used to link Better Auth users to their extended community profiles.
 * Email is normalized to lowercase for consistent lookups.
 *
 * @param email - The email address to look up
 * @returns The user profile or null if not found
 */
export const getUserProfileByEmail = query({
  args: {
    email: v.string(),
  },
  returns: v.union(
    v.object({
      _id: v.id("users"),
      _creationTime: v.number(),
      email: v.string(),
      name: v.optional(v.string()),
      bio: v.optional(v.string()),
      avatarStorageId: v.optional(v.id("_storage")),
      visibility: v.union(v.literal("public"), v.literal("private")),
      role: v.union(
        v.literal("admin"),
        v.literal("moderator"),
        v.literal("member")
      ),
      points: v.number(),
      level: v.number(),
      notificationPrefs: v.optional(
        v.object({
          emailComments: v.boolean(),
          emailReplies: v.boolean(),
          emailFollowers: v.boolean(),
          emailEvents: v.boolean(),
          emailCourses: v.boolean(),
          emailDMs: v.boolean(),
          digestFrequency: v.union(
            v.literal("immediate"),
            v.literal("daily"),
            v.literal("weekly"),
            v.literal("off")
          ),
        })
      ),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    // Normalize email to lowercase for consistent lookups
    const normalizedEmail = args.email.toLowerCase().trim();

    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .unique();

    return user;
  },
});

/**
 * Search members by name for @mentions.
 *
 * Uses the search_name search index for efficient full-text search.
 * Returns members whose name matches the search query.
 *
 * @param query - The search query (full-text search on name)
 * @param limit - Maximum number of results (default 5)
 * @param visibility - Optional visibility filter ("public" or "private")
 * @returns Array of matching members with their avatar URLs
 */
export const searchMembers = query({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
    visibility: v.optional(v.union(v.literal("public"), v.literal("private"))),
  },
  returns: v.object({
    members: v.array(
      v.object({
        _id: v.id("users"),
        name: v.optional(v.string()),
        avatarUrl: v.optional(v.string()),
      })
    ),
  }),
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const limit = args.limit ?? 5;
    const searchQuery = args.query.trim();

    let users;

    if (searchQuery) {
      // Use search index for name matching
      const searchBuilder = ctx.db
        .query("users")
        .withSearchIndex("search_name", (q) => {
          let search = q.search("name", searchQuery);
          // Apply visibility filter if provided
          if (args.visibility) {
            search = search.eq("visibility", args.visibility);
          }
          return search;
        });

      users = await searchBuilder.take(limit);
    } else {
      // No query provided - return recent users
      // TODO: This uses a linear scan which won't scale well with many users.
      // Consider adding a dedicated index for "recent users" queries or
      // requiring a minimum query length for @mentions.
      let queryBuilder = ctx.db.query("users").order("desc");

      // If visibility filter is provided, use the index
      if (args.visibility) {
        queryBuilder = ctx.db
          .query("users")
          .withIndex("by_role")
          .filter((q) => q.eq(q.field("visibility"), args.visibility));
      }

      users = await queryBuilder.take(limit);
    }

    // Get avatar URLs
    const membersWithAvatars = await Promise.all(
      users.map(async (user) => {
        let avatarUrl: string | undefined;
        if (user.avatarStorageId) {
          avatarUrl =
            (await ctx.storage.getUrl(user.avatarStorageId)) ?? undefined;
        }
        return {
          _id: user._id,
          name: user.name,
          avatarUrl,
        };
      })
    );

    return { members: membersWithAvatars };
  },
});
