/**
 * Search Validators
 *
 * Output validators for global search query results.
 * Each category has its own result type with relevant metadata.
 */

import { v } from "convex/values";

/**
 * Post search result - includes author and space context
 */
export const postSearchResult = v.object({
  type: v.literal("post"),
  id: v.id("posts"),
  title: v.string(),
  preview: v.string(),
  authorName: v.string(),
  spaceId: v.id("spaces"),
  spaceName: v.string(),
  createdAt: v.number(),
});

/**
 * Member search result - includes level and avatar
 */
export const memberSearchResult = v.object({
  type: v.literal("member"),
  id: v.id("users"),
  title: v.string(),
  preview: v.string(),
  level: v.number(),
  avatarStorageId: v.optional(v.id("_storage")),
});

/**
 * Space search result - includes icon
 */
export const spaceSearchResult = v.object({
  type: v.literal("space"),
  id: v.id("spaces"),
  title: v.string(),
  preview: v.string(),
  icon: v.optional(v.string()),
});

/**
 * Course search result - includes enrollment count
 */
export const courseSearchResult = v.object({
  type: v.literal("course"),
  id: v.id("courses"),
  title: v.string(),
  preview: v.string(),
  enrollmentCount: v.number(),
});

/**
 * Event search result - includes start time and location
 */
export const eventSearchResult = v.object({
  type: v.literal("event"),
  id: v.id("events"),
  title: v.string(),
  preview: v.string(),
  startTime: v.number(),
  location: v.optional(v.string()),
});

/**
 * Combined global search output with all categories
 */
export const globalSearchOutput = v.object({
  posts: v.array(postSearchResult),
  members: v.array(memberSearchResult),
  spaces: v.array(spaceSearchResult),
  courses: v.array(courseSearchResult),
  events: v.array(eventSearchResult),
});
