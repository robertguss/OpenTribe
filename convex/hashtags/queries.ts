/**
 * Hashtag Queries
 *
 * Search and list hashtags for the suggestion dropdown.
 */

import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireAuth } from "../_lib/permissions";

/**
 * Search hashtags by name prefix.
 *
 * Returns matching hashtags sorted by usage count (most popular first).
 * If query is empty, returns the most popular hashtags.
 *
 * @param query - Search query (matches tag names starting with this)
 * @param limit - Maximum results to return (default 10)
 */
export const searchHashtags = query({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
  },
  returns: v.object({
    hashtags: v.array(
      v.object({
        _id: v.id("hashtags"),
        name: v.string(),
        usageCount: v.number(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const limit = args.limit ?? 10;
    const searchQuery = args.query.trim().toLowerCase();

    let hashtags;

    if (searchQuery) {
      // Use search index for name matching
      hashtags = await ctx.db
        .query("hashtags")
        .withSearchIndex("search_name", (q) => q.search("name", searchQuery))
        .take(limit);
    } else {
      // No query - return most popular hashtags
      hashtags = await ctx.db
        .query("hashtags")
        .withIndex("by_usageCount")
        .order("desc")
        .take(limit);
    }

    return {
      hashtags: hashtags.map((h) => ({
        _id: h._id,
        name: h.name,
        usageCount: h.usageCount,
      })),
    };
  },
});

/**
 * Get popular hashtags.
 *
 * Returns the most used hashtags, useful for displaying trending tags.
 *
 * @param limit - Maximum results to return (default 10)
 */
export const getPopularHashtags = query({
  args: {
    limit: v.optional(v.number()),
  },
  returns: v.array(
    v.object({
      _id: v.id("hashtags"),
      name: v.string(),
      usageCount: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const limit = args.limit ?? 10;

    const hashtags = await ctx.db
      .query("hashtags")
      .withIndex("by_usageCount")
      .order("desc")
      .take(limit);

    return hashtags.map((h) => ({
      _id: h._id,
      name: h.name,
      usageCount: h.usageCount,
    }));
  },
});

/**
 * Check if a hashtag exists by name.
 *
 * @param name - The hashtag name (without #)
 */
export const getHashtagByName = query({
  args: {
    name: v.string(),
  },
  returns: v.union(
    v.object({
      _id: v.id("hashtags"),
      name: v.string(),
      usageCount: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const normalizedName = args.name.trim().toLowerCase();

    const hashtag = await ctx.db
      .query("hashtags")
      .withIndex("by_name", (q) => q.eq("name", normalizedName))
      .unique();

    if (!hashtag) return null;

    return {
      _id: hashtag._id,
      name: hashtag.name,
      usageCount: hashtag.usageCount,
    };
  },
});
