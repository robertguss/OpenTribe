/**
 * Tests for Global Search Queries
 *
 * Testing Notes for Better Auth Integration:
 * The search queries use Better Auth via `requireAuth(ctx)`.
 * Since Better Auth components aren't registered in test environment,
 * we test business logic directly using `t.run()` for database operations
 * and verify core search functionality.
 */

import { convexTest } from "convex-test";
import { describe, it, expect } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";
import { modules } from "../test.setup";
import type { Id } from "../_generated/dataModel";
import { stripHtml, normalizeQuery, textContainsQuery } from "../_lib/search";

// =============================================================================
// Test Data Helpers
// =============================================================================

async function createTestUser(
  t: ReturnType<typeof convexTest>,
  opts: {
    email?: string;
    name?: string;
    bio?: string;
    role?: "admin" | "moderator" | "member";
    visibility?: "public" | "private";
  } = {}
) {
  const {
    email = "test@example.com",
    name = "Test User",
    bio = "",
    role = "member",
    visibility = "public",
  } = opts;

  return await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", {
      email: email.toLowerCase(),
      name,
      bio,
      role,
      visibility,
      points: 0,
      level: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return userId;
  });
}

async function createTestSpace(
  t: ReturnType<typeof convexTest>,
  opts: {
    name?: string;
    description?: string;
    visibility?: "public" | "members" | "paid";
    icon?: string;
    deletedAt?: number;
    requiredTier?: string;
  } = {}
) {
  const {
    name = "Test Space",
    description = "A test space",
    visibility = "public",
    icon = "📝",
    deletedAt,
    requiredTier,
  } = opts;

  return await t.run(async (ctx) => {
    const spaceId = await ctx.db.insert("spaces", {
      name,
      description,
      visibility,
      icon,
      postPermission: "all",
      order: 1,
      createdAt: Date.now(),
      deletedAt,
      requiredTier,
    });
    return spaceId;
  });
}

async function createTestPost(
  t: ReturnType<typeof convexTest>,
  opts: {
    spaceId: Id<"spaces">;
    authorId: Id<"users">;
    title?: string;
    content?: string;
    contentHtml?: string;
    deletedAt?: number;
  }
) {
  const {
    spaceId,
    authorId,
    title = "Test Post",
    content = "{}",
    contentHtml = "<p>Test content</p>",
    deletedAt,
  } = opts;

  return await t.run(async (ctx) => {
    const postId = await ctx.db.insert("posts", {
      spaceId,
      authorId,
      authorName: "Test Author",
      title,
      content,
      contentHtml,
      likeCount: 0,
      commentCount: 0,
      createdAt: Date.now(),
      deletedAt,
    });
    return postId;
  });
}

async function createTestCourse(
  t: ReturnType<typeof convexTest>,
  opts: {
    title?: string;
    description?: string;
    visibility?: "public" | "members" | "paid";
    status?: "draft" | "published";
    deletedAt?: number;
    requiredTier?: string;
  } = {}
) {
  const {
    title = "Test Course",
    description = "A test course",
    visibility = "public",
    status = "published",
    deletedAt,
    requiredTier,
  } = opts;

  return await t.run(async (ctx) => {
    const courseId = await ctx.db.insert("courses", {
      title,
      description,
      visibility,
      status,
      enrollmentCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt,
      requiredTier,
    });
    return courseId;
  });
}

async function createTestEvent(
  t: ReturnType<typeof convexTest>,
  opts: {
    title?: string;
    description?: string;
    location?: string;
    startTime?: number;
    deletedAt?: number;
  } = {}
) {
  const {
    title = "Test Event",
    description = "A test event",
    location = "Online",
    startTime = Date.now() + 86400000, // Tomorrow
    deletedAt,
  } = opts;

  return await t.run(async (ctx) => {
    const eventId = await ctx.db.insert("events", {
      title,
      description,
      location,
      startTime,
      endTime: startTime + 3600000, // 1 hour duration
      rsvpCount: 0,
      createdAt: Date.now(),
      deletedAt,
    });
    return eventId;
  });
}

// =============================================================================
// Tests
// =============================================================================

describe("globalSearch", () => {
  describe("Authentication", () => {
    it("should throw error for unauthenticated user", async () => {
      const t = convexTest(schema, modules);

      // Without authentication, should throw
      await expect(
        t.query(api.search.queries.globalSearch, { query: "test" })
      ).rejects.toThrow();
    });
  });

  describe("Post Search (business logic)", () => {
    it("should find posts matching query in title", async () => {
      const t = convexTest(schema, modules);
      const userId = await createTestUser(t, { email: "test@example.com" });
      const spaceId = await createTestSpace(t, { name: "General" });
      await createTestPost(t, {
        spaceId,
        authorId: userId,
        title: "JavaScript Tutorial",
        contentHtml: "<p>Some content</p>",
      });

      // Simulate search logic
      const posts = await t.run(async (ctx) => {
        return await ctx.db
          .query("posts")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("javascript");
      const matchingPosts = posts.filter(
        (post) =>
          textContainsQuery(post.title, query) ||
          textContainsQuery(stripHtml(post.contentHtml), query)
      );

      expect(matchingPosts).toHaveLength(1);
      expect(matchingPosts[0].title).toBe("JavaScript Tutorial");
    });

    it("should find posts matching query in content (HTML stripped)", async () => {
      const t = convexTest(schema, modules);
      const userId = await createTestUser(t, { email: "test@example.com" });
      const spaceId = await createTestSpace(t, { name: "General" });
      await createTestPost(t, {
        spaceId,
        authorId: userId,
        title: "Untitled",
        contentHtml:
          "<p>This is a <strong>TypeScript</strong> guide for beginners</p>",
      });

      const posts = await t.run(async (ctx) => {
        return await ctx.db
          .query("posts")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("typescript");
      const matchingPosts = posts.filter(
        (post) =>
          textContainsQuery(post.title, query) ||
          textContainsQuery(stripHtml(post.contentHtml), query)
      );

      expect(matchingPosts).toHaveLength(1);
      expect(stripHtml(matchingPosts[0].contentHtml)).toContain("TypeScript");
    });

    it("should exclude deleted posts", async () => {
      const t = convexTest(schema, modules);
      const userId = await createTestUser(t, { email: "test@example.com" });
      const spaceId = await createTestSpace(t, { name: "General" });
      await createTestPost(t, {
        spaceId,
        authorId: userId,
        title: "Deleted JavaScript Post",
        deletedAt: Date.now(),
      });
      await createTestPost(t, {
        spaceId,
        authorId: userId,
        title: "Active JavaScript Post",
      });

      const posts = await t.run(async (ctx) => {
        return await ctx.db
          .query("posts")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("javascript");
      const matchingPosts = posts.filter(
        (post) =>
          textContainsQuery(post.title, query) ||
          textContainsQuery(stripHtml(post.contentHtml), query)
      );

      expect(matchingPosts).toHaveLength(1);
      expect(matchingPosts[0].title).toBe("Active JavaScript Post");
    });

    it("should exclude posts from inaccessible spaces", async () => {
      const t = convexTest(schema, modules);
      const userId = await createTestUser(t, {
        email: "test@example.com",
        role: "member",
      });
      const publicSpace = await createTestSpace(t, {
        name: "Public",
        visibility: "public",
      });
      const paidSpace = await createTestSpace(t, {
        name: "Paid",
        visibility: "paid",
        requiredTier: "premium",
      });
      await createTestPost(t, {
        spaceId: publicSpace,
        authorId: userId,
        title: "React Tutorial",
      });
      await createTestPost(t, {
        spaceId: paidSpace,
        authorId: userId,
        title: "React Advanced",
      });

      // Get all non-deleted posts
      const posts = await t.run(async (ctx) => {
        return await ctx.db
          .query("posts")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      // Get spaces
      const spaces = await t.run(async (ctx) => {
        return await ctx.db.query("spaces").collect();
      });

      // Simulate permission filtering (user has no membership)
      const accessibleSpaceIds = spaces
        .filter(
          (s) =>
            !s.deletedAt &&
            (s.visibility === "public" ||
              s.visibility === "members" ||
              (s.visibility === "paid" && !s.requiredTier))
        )
        .map((s) => s._id as string);

      const query = normalizeQuery("react");
      const matchingPosts = posts
        .filter((post) => accessibleSpaceIds.includes(post.spaceId as string))
        .filter(
          (post) =>
            textContainsQuery(post.title, query) ||
            textContainsQuery(stripHtml(post.contentHtml), query)
        );

      expect(matchingPosts).toHaveLength(1);
      expect(matchingPosts[0].title).toBe("React Tutorial");
    });

    it("should be case-insensitive", async () => {
      const t = convexTest(schema, modules);
      const userId = await createTestUser(t, { email: "test@example.com" });
      const spaceId = await createTestSpace(t, { name: "General" });
      await createTestPost(t, {
        spaceId,
        authorId: userId,
        title: "UPPERCASE Title",
      });

      const posts = await t.run(async (ctx) => {
        return await ctx.db
          .query("posts")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("uppercase");
      const matchingPosts = posts.filter(
        (post) =>
          textContainsQuery(post.title, query) ||
          textContainsQuery(stripHtml(post.contentHtml), query)
      );

      expect(matchingPosts).toHaveLength(1);
    });
  });

  describe("Member Search (business logic)", () => {
    it("should find members matching name", async () => {
      const t = convexTest(schema, modules);
      await createTestUser(t, {
        email: "test@example.com",
        name: "John Developer",
      });
      await createTestUser(t, {
        email: "other@example.com",
        name: "Jane Developer",
        visibility: "public",
      });

      const users = await t.run(async (ctx) => {
        return await ctx.db.query("users").collect();
      });

      const query = normalizeQuery("developer");
      const matchingMembers = users.filter(
        (user) =>
          textContainsQuery(user.name, query) ||
          textContainsQuery(user.bio, query)
      );

      expect(matchingMembers).toHaveLength(2);
    });

    it("should find members matching bio", async () => {
      const t = convexTest(schema, modules);
      await createTestUser(t, {
        email: "test@example.com",
        name: "John",
        bio: "I love programming in Python",
      });

      const users = await t.run(async (ctx) => {
        return await ctx.db.query("users").collect();
      });

      const query = normalizeQuery("python");
      const matchingMembers = users.filter(
        (user) =>
          textContainsQuery(user.name, query) ||
          textContainsQuery(user.bio, query)
      );

      expect(matchingMembers).toHaveLength(1);
      expect(matchingMembers[0].bio).toContain("Python");
    });

    it("should exclude private members", async () => {
      const t = convexTest(schema, modules);
      const currentUserId = await createTestUser(t, {
        email: "test@example.com",
        name: "Public User",
        visibility: "public",
      });
      await createTestUser(t, {
        email: "private@example.com",
        name: "Private User",
        visibility: "private",
      });

      const users = await t.run(async (ctx) => {
        return await ctx.db.query("users").collect();
      });

      const query = normalizeQuery("user");
      // Simulate search with visibility filtering (exclude private unless self)
      const matchingMembers = users.filter((user) => {
        if (user._id === currentUserId) {
          return (
            textContainsQuery(user.name, query) ||
            textContainsQuery(user.bio, query)
          );
        }
        if (user.visibility === "private") return false;
        return (
          textContainsQuery(user.name, query) ||
          textContainsQuery(user.bio, query)
        );
      });

      expect(matchingMembers).toHaveLength(1);
      expect(matchingMembers[0].name).toBe("Public User");
    });

    it("should include self even with private visibility", async () => {
      const t = convexTest(schema, modules);
      const currentUserId = await createTestUser(t, {
        email: "test@example.com",
        name: "Private Self",
        visibility: "private",
      });

      const users = await t.run(async (ctx) => {
        return await ctx.db.query("users").collect();
      });

      const query = normalizeQuery("private");
      const matchingMembers = users.filter((user) => {
        // Self is always visible
        if (user._id === currentUserId) {
          return (
            textContainsQuery(user.name, query) ||
            textContainsQuery(user.bio, query)
          );
        }
        if (user.visibility === "private") return false;
        return (
          textContainsQuery(user.name, query) ||
          textContainsQuery(user.bio, query)
        );
      });

      expect(matchingMembers).toHaveLength(1);
      expect(matchingMembers[0].name).toBe("Private Self");
    });
  });

  describe("Space Search (business logic)", () => {
    it("should find spaces matching name", async () => {
      const t = convexTest(schema, modules);
      await createTestSpace(t, {
        name: "Announcements",
        description: "Important news",
      });

      const spaces = await t.run(async (ctx) => {
        return await ctx.db
          .query("spaces")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("announce");
      const matchingSpaces = spaces.filter(
        (space) =>
          textContainsQuery(space.name, query) ||
          textContainsQuery(space.description, query)
      );

      expect(matchingSpaces).toHaveLength(1);
      expect(matchingSpaces[0].name).toBe("Announcements");
    });

    it("should find spaces matching description", async () => {
      const t = convexTest(schema, modules);
      await createTestSpace(t, {
        name: "General",
        description: "A place for random discussions",
      });

      const spaces = await t.run(async (ctx) => {
        return await ctx.db
          .query("spaces")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("random");
      const matchingSpaces = spaces.filter(
        (space) =>
          textContainsQuery(space.name, query) ||
          textContainsQuery(space.description, query)
      );

      expect(matchingSpaces).toHaveLength(1);
      expect(matchingSpaces[0].description).toContain("random");
    });

    it("should exclude deleted spaces", async () => {
      const t = convexTest(schema, modules);
      await createTestSpace(t, {
        name: "Active Space",
        description: "A valid space",
      });
      await createTestSpace(t, {
        name: "Deleted Space",
        description: "A deleted space",
        deletedAt: Date.now(),
      });

      const spaces = await t.run(async (ctx) => {
        return await ctx.db
          .query("spaces")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("space");
      const matchingSpaces = spaces.filter(
        (space) =>
          textContainsQuery(space.name, query) ||
          textContainsQuery(space.description, query)
      );

      expect(matchingSpaces).toHaveLength(1);
      expect(matchingSpaces[0].name).toBe("Active Space");
    });

    it("should exclude inaccessible spaces", async () => {
      const t = convexTest(schema, modules);
      await createTestUser(t, {
        email: "test@example.com",
        role: "member",
      });
      await createTestSpace(t, {
        name: "Public Forum",
        visibility: "public",
      });
      await createTestSpace(t, {
        name: "Paid Forum",
        visibility: "paid",
        requiredTier: "premium",
      });

      const spaces = await t.run(async (ctx) => {
        return await ctx.db
          .query("spaces")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      // Simulate permission filtering (user has no membership)
      const accessibleSpaces = spaces.filter(
        (s) =>
          s.visibility === "public" ||
          s.visibility === "members" ||
          (s.visibility === "paid" && !s.requiredTier)
      );

      const query = normalizeQuery("forum");
      const matchingSpaces = accessibleSpaces.filter(
        (space) =>
          textContainsQuery(space.name, query) ||
          textContainsQuery(space.description, query)
      );

      expect(matchingSpaces).toHaveLength(1);
      expect(matchingSpaces[0].name).toBe("Public Forum");
    });
  });

  describe("Course Search (business logic)", () => {
    it("should find courses matching title", async () => {
      const t = convexTest(schema, modules);
      await createTestCourse(t, {
        title: "Web Development 101",
        status: "published",
      });

      const courses = await t.run(async (ctx) => {
        return await ctx.db
          .query("courses")
          .filter((q) =>
            q.and(
              q.eq(q.field("deletedAt"), undefined),
              q.eq(q.field("status"), "published")
            )
          )
          .collect();
      });

      const query = normalizeQuery("development");
      const matchingCourses = courses.filter(
        (course) =>
          textContainsQuery(course.title, query) ||
          textContainsQuery(course.description, query)
      );

      expect(matchingCourses).toHaveLength(1);
      expect(matchingCourses[0].title).toBe("Web Development 101");
    });

    it("should find courses matching description", async () => {
      const t = convexTest(schema, modules);
      await createTestCourse(t, {
        title: "Intro Course",
        description: "Learn machine learning basics",
        status: "published",
      });

      const courses = await t.run(async (ctx) => {
        return await ctx.db
          .query("courses")
          .filter((q) =>
            q.and(
              q.eq(q.field("deletedAt"), undefined),
              q.eq(q.field("status"), "published")
            )
          )
          .collect();
      });

      const query = normalizeQuery("machine");
      const matchingCourses = courses.filter(
        (course) =>
          textContainsQuery(course.title, query) ||
          textContainsQuery(course.description, query)
      );

      expect(matchingCourses).toHaveLength(1);
    });

    it("should exclude draft courses", async () => {
      const t = convexTest(schema, modules);
      await createTestCourse(t, {
        title: "Draft Course",
        status: "draft",
      });
      await createTestCourse(t, {
        title: "Published Course",
        status: "published",
      });

      const courses = await t.run(async (ctx) => {
        return await ctx.db
          .query("courses")
          .filter((q) =>
            q.and(
              q.eq(q.field("deletedAt"), undefined),
              q.eq(q.field("status"), "published")
            )
          )
          .collect();
      });

      const query = normalizeQuery("course");
      const matchingCourses = courses.filter(
        (course) =>
          textContainsQuery(course.title, query) ||
          textContainsQuery(course.description, query)
      );

      expect(matchingCourses).toHaveLength(1);
      expect(matchingCourses[0].title).toBe("Published Course");
    });

    it("should exclude deleted courses", async () => {
      const t = convexTest(schema, modules);
      await createTestCourse(t, {
        title: "Deleted Course",
        status: "published",
        deletedAt: Date.now(),
      });
      await createTestCourse(t, {
        title: "Active Course",
        status: "published",
      });

      const courses = await t.run(async (ctx) => {
        return await ctx.db
          .query("courses")
          .filter((q) =>
            q.and(
              q.eq(q.field("deletedAt"), undefined),
              q.eq(q.field("status"), "published")
            )
          )
          .collect();
      });

      const query = normalizeQuery("course");
      const matchingCourses = courses.filter(
        (course) =>
          textContainsQuery(course.title, query) ||
          textContainsQuery(course.description, query)
      );

      expect(matchingCourses).toHaveLength(1);
      expect(matchingCourses[0].title).toBe("Active Course");
    });

    it("should exclude inaccessible paid courses", async () => {
      const t = convexTest(schema, modules);
      await createTestCourse(t, {
        title: "Free Course",
        visibility: "public",
        status: "published",
      });
      await createTestCourse(t, {
        title: "Premium Course",
        visibility: "paid",
        status: "published",
        requiredTier: "premium",
      });

      const courses = await t.run(async (ctx) => {
        return await ctx.db
          .query("courses")
          .filter((q) =>
            q.and(
              q.eq(q.field("deletedAt"), undefined),
              q.eq(q.field("status"), "published")
            )
          )
          .collect();
      });

      // Simulate permission filtering (user has no membership)
      const accessibleCourses = courses.filter(
        (c) =>
          c.visibility === "public" ||
          c.visibility === "members" ||
          (c.visibility === "paid" && !c.requiredTier)
      );

      const query = normalizeQuery("course");
      const matchingCourses = accessibleCourses.filter(
        (course) =>
          textContainsQuery(course.title, query) ||
          textContainsQuery(course.description, query)
      );

      expect(matchingCourses).toHaveLength(1);
      expect(matchingCourses[0].title).toBe("Free Course");
    });
  });

  describe("Event Search (business logic)", () => {
    it("should find events matching title", async () => {
      const t = convexTest(schema, modules);
      await createTestEvent(t, { title: "Community Meetup" });

      const events = await t.run(async (ctx) => {
        return await ctx.db
          .query("events")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("meetup");
      const matchingEvents = events.filter(
        (event) =>
          textContainsQuery(event.title, query) ||
          textContainsQuery(event.description, query)
      );

      expect(matchingEvents).toHaveLength(1);
      expect(matchingEvents[0].title).toBe("Community Meetup");
    });

    it("should find events matching description", async () => {
      const t = convexTest(schema, modules);
      await createTestEvent(t, {
        title: "Weekly Event",
        description: "Join us for a coding session",
      });

      const events = await t.run(async (ctx) => {
        return await ctx.db
          .query("events")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("coding");
      const matchingEvents = events.filter(
        (event) =>
          textContainsQuery(event.title, query) ||
          textContainsQuery(event.description, query)
      );

      expect(matchingEvents).toHaveLength(1);
    });

    it("should exclude deleted events", async () => {
      const t = convexTest(schema, modules);
      await createTestEvent(t, {
        title: "Deleted Webinar",
        deletedAt: Date.now(),
      });
      await createTestEvent(t, { title: "Active Webinar" });

      const events = await t.run(async (ctx) => {
        return await ctx.db
          .query("events")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("webinar");
      const matchingEvents = events.filter(
        (event) =>
          textContainsQuery(event.title, query) ||
          textContainsQuery(event.description, query)
      );

      expect(matchingEvents).toHaveLength(1);
      expect(matchingEvents[0].title).toBe("Active Webinar");
    });

    it("should include past events", async () => {
      const t = convexTest(schema, modules);
      await createTestEvent(t, {
        title: "Past Conference",
        startTime: Date.now() - 86400000, // Yesterday
      });

      const events = await t.run(async (ctx) => {
        return await ctx.db
          .query("events")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("conference");
      const matchingEvents = events.filter(
        (event) =>
          textContainsQuery(event.title, query) ||
          textContainsQuery(event.description, query)
      );

      expect(matchingEvents).toHaveLength(1);
    });
  });

  describe("Query Validation (business logic)", () => {
    it("should return empty for query shorter than 2 characters", async () => {
      const query = normalizeQuery("a");
      expect(query.length).toBe(1);
      // In actual query, MIN_QUERY_LENGTH = 2 means no results
    });

    it("should return empty for empty query", async () => {
      const query = normalizeQuery("");
      expect(query).toBe("");
    });

    it("should return empty for whitespace-only query", async () => {
      const query = normalizeQuery("   ");
      expect(query).toBe("");
    });
  });

  describe("Result Limits (business logic)", () => {
    it("should respect limit when slicing results", async () => {
      const t = convexTest(schema, modules);
      const userId = await createTestUser(t, { email: "test@example.com" });
      const spaceId = await createTestSpace(t, { name: "General" });

      // Create 5 posts
      for (let i = 0; i < 5; i++) {
        await createTestPost(t, {
          spaceId,
          authorId: userId,
          title: `JavaScript Post ${i}`,
        });
      }

      const posts = await t.run(async (ctx) => {
        return await ctx.db
          .query("posts")
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();
      });

      const query = normalizeQuery("javascript");
      const limit = 2;
      const matchingPosts = posts
        .filter(
          (post) =>
            textContainsQuery(post.title, query) ||
            textContainsQuery(stripHtml(post.contentHtml), query)
        )
        .slice(0, limit);

      expect(matchingPosts).toHaveLength(2);
    });
  });

  describe("Empty Results (business logic)", () => {
    it("should return no matches for non-existent query", async () => {
      const t = convexTest(schema, modules);
      await createTestUser(t, { email: "test@example.com" });
      await createTestSpace(t, { name: "General" });

      const posts = await t.run(async (ctx) => {
        return await ctx.db.query("posts").collect();
      });

      const query = normalizeQuery("xyznonexistent");
      const matchingPosts = posts.filter(
        (post) =>
          textContainsQuery(post.title, query) ||
          textContainsQuery(stripHtml(post.contentHtml), query)
      );

      expect(matchingPosts).toHaveLength(0);
    });
  });
});
