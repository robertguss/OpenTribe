/**
 * Hashtag Mutations
 *
 * Create and update hashtags.
 */

import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireAuth } from "../_lib/permissions";

/**
 * Create a new hashtag or get existing one.
 *
 * If the hashtag already exists, returns it.
 * If it doesn't exist, creates it with usageCount of 0.
 *
 * @param name - The hashtag name (without #)
 * @returns The hashtag ID and name
 */
export const createOrGetHashtag = mutation({
  args: {
    name: v.string(),
  },
  returns: v.object({
    _id: v.id("hashtags"),
    name: v.string(),
    usageCount: v.number(),
    isNew: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    // Normalize the name (lowercase, trim, remove special chars)
    const normalizedName = args.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");

    if (!normalizedName) {
      throw new Error("Invalid hashtag name");
    }

    if (normalizedName.length > 50) {
      throw new Error("Hashtag name too long (max 50 characters)");
    }

    // Check if hashtag already exists
    const existing = await ctx.db
      .query("hashtags")
      .withIndex("by_name", (q) => q.eq("name", normalizedName))
      .unique();

    if (existing) {
      return {
        _id: existing._id,
        name: existing.name,
        usageCount: existing.usageCount,
        isNew: false,
      };
    }

    // Get the user's profile for createdBy
    const profile = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", user.email.toLowerCase()))
      .unique();

    if (!profile) {
      throw new Error("User profile not found");
    }

    // Create new hashtag
    const hashtagId = await ctx.db.insert("hashtags", {
      name: normalizedName,
      usageCount: 0,
      createdBy: profile._id,
      createdAt: Date.now(),
    });

    return {
      _id: hashtagId,
      name: normalizedName,
      usageCount: 0,
      isNew: true,
    };
  },
});

/**
 * Increment the usage count for a hashtag.
 *
 * Called when a post with this hashtag is created.
 *
 * @param hashtagId - The hashtag ID
 */
export const incrementUsage = mutation({
  args: {
    hashtagId: v.id("hashtags"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const hashtag = await ctx.db.get(args.hashtagId);
    if (!hashtag) {
      throw new Error("Hashtag not found");
    }

    await ctx.db.patch(args.hashtagId, {
      usageCount: hashtag.usageCount + 1,
    });

    return null;
  },
});

/**
 * Decrement the usage count for a hashtag.
 *
 * Called when a post with this hashtag is deleted.
 *
 * @param hashtagId - The hashtag ID
 */
export const decrementUsage = mutation({
  args: {
    hashtagId: v.id("hashtags"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const hashtag = await ctx.db.get(args.hashtagId);
    if (!hashtag) {
      throw new Error("Hashtag not found");
    }

    await ctx.db.patch(args.hashtagId, {
      usageCount: Math.max(0, hashtag.usageCount - 1),
    });

    return null;
  },
});
