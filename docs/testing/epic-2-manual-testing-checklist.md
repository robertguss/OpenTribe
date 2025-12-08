# Epic 2: Community Spaces & Content - Manual Testing Checklist

This document provides a comprehensive manual testing checklist for all features implemented in Epic 2. Test each item in order and check off as you verify functionality.

## Prerequisites

Before testing, ensure:

- [ ] You have admin credentials for testing admin features
- [ ] You have moderator credentials for testing moderation features
- [ ] You have member credentials for testing member features
- [ ] The development server is running (`pnpm run dev`)
- [ ] You are logged in with the appropriate role for each test section

---

## Story 2.1: Space Management for Admins

**Role Required: Admin**

### AC1: Space List View

- [ ] Navigate to `/admin/spaces`
- [ ] Verify list of existing spaces is displayed
- [ ] Each space shows: name, icon, description preview
- [ ] Each space shows: visibility badge (public/members/paid)
- [ ] Each space shows: member count (placeholder: 0 for now)
- [ ] Each space has drag handles for reordering

### AC2: Create Space Form

- [ ] Click "Create Space" button
- [ ] Verify form displays with all required fields:
  - [ ] Name field (required, 50 char max)
  - [ ] Description field (optional, 200 char max)
  - [ ] Icon picker (emoji or Lucide icon)
  - [ ] Visibility selector (public, members-only, paid-tier-only)
  - [ ] Post permission selector (all members, moderators+, admin only)

### AC3: Create Space Success

- [ ] Fill in valid space data
- [ ] Submit the form
- [ ] Verify space is created
- [ ] Verify space appears in the sidebar
- [ ] Verify success toast notification appears

### AC4: Drag-and-Drop Reorder

- [ ] Drag a space to reorder it
- [ ] Drop the space in a new position
- [ ] Verify order updates immediately
- [ ] Open another browser/incognito tab logged in as same user
- [ ] Verify order change is reflected in real-time
- [ ] Refresh page and verify order persists

### AC5: Edit Space

- [ ] Click edit on an existing space
- [ ] Modify some settings (name, description, etc.)
- [ ] Submit changes
- [ ] Verify changes save and update immediately

### AC6: Delete Space

- [ ] Click delete on a space
- [ ] Verify confirmation dialog appears with message "Delete [name]? All posts will be archived."
- [ ] Confirm deletion
- [ ] Verify space is soft-deleted and disappears from navigation

---

## Story 2.2: Space Navigation Sidebar

**Role Required: Member (logged in)**

### AC1: Space List Display

- [ ] Log in and view the sidebar
- [ ] Verify spaces are grouped by visibility you can access
- [ ] Public spaces are always visible
- [ ] Members-only spaces visible if you're a member
- [ ] Paid-only spaces visible if you have the required tier

### AC2: Space Item Display

- [ ] Verify each space shows: space icon
- [ ] Verify each space shows: space name
- [ ] Create a new post in a space from another account
- [ ] Verify unread indicator (dot) appears on the space

### AC3: Space Navigation

- [ ] Click a space in the sidebar
- [ ] Verify navigation to that space's feed
- [ ] Verify space is highlighted as active (green background #E8F0EA)
- [ ] Verify URL updates to `/spaces/[spaceId]`

### AC4: Keyboard Shortcuts

- [ ] Press `G` then `S` - verify spaces list opens/focuses
- [ ] Press `J` - verify selection moves down
- [ ] Press `K` - verify selection moves up
- [ ] Press `Enter` - verify selected space opens
- [ ] Press `Escape` - verify exits keyboard navigation mode

### AC5: Real-time Updates

- [ ] Have admin add/modify/reorder spaces in another tab
- [ ] Verify sidebar updates in real-time without page refresh

### AC6: Mobile Bottom Nav

- [ ] Resize browser to mobile width (<768px)
- [ ] Verify spaces appear in bottom navigation bar or hamburger menu
- [ ] Verify sidebar collapses appropriately

---

## Story 2.3: Rich Text Post Composer

**Role Required: Member with posting permissions**

### AC1: Editor Display

- [ ] Navigate to a space where you can post
- [ ] Focus the post composer
- [ ] Verify Tiptap editor with toolbar is displayed
- [ ] Verify toolbar includes: Bold, Italic, Underline buttons
- [ ] Verify toolbar includes: Headings (H1, H2, H3)
- [ ] Verify toolbar includes: Bullet and numbered lists
- [ ] Verify toolbar includes: Code block with syntax highlighting
- [ ] Verify toolbar includes: Link insertion
- [ ] Verify toolbar includes: Image upload
- [ ] Verify toolbar includes: Video embed (YouTube, Vimeo)

### AC2: @Mentions

- [ ] Type `@` followed by characters
- [ ] Verify autocomplete dropdown appears with matching members
- [ ] Select a member from dropdown
- [ ] Verify @mention link is inserted

### AC3: Hashtags

- [ ] Type `#` followed by characters (e.g., `#testing`)
- [ ] Verify hashtag is created and styled
- [ ] Verify hashtag renders as styled text

### AC4: Image Upload

- [ ] Drag an image into the editor
- [ ] Verify image uploads (progress indicator may show)
- [ ] Verify image appears inline in the content

### AC5: Post Submission

- [ ] Click "Post" button
- [ ] Verify post appears in the space immediately (optimistic UI)
- [ ] Verify points are awarded (check profile - 10 pts per post)
- [ ] Verify composer clears after posting

### AC6: Keyboard Submit

- [ ] Type content in composer
- [ ] Press `Cmd+Enter` (Mac) or `Ctrl+Enter` (Windows)
- [ ] Verify post submits if form is valid

### AC7: Video Embeds

- [ ] Paste a YouTube URL (e.g., `https://www.youtube.com/watch?v=dQw4w9WgXcQ`)
- [ ] Verify embed URL is extracted
- [ ] Verify embedded video player preview displays
- [ ] Test with a Vimeo URL as well

---

## Story 2.4: Post Display and Engagement Actions

**Role Required: Member**

### AC1: Post Card Display

- [ ] Navigate to a space feed with posts
- [ ] Verify each PostCard displays:
  - [ ] Author avatar
  - [ ] Author name
  - [ ] Author level badge
  - [ ] Space name (if in activity feed)
  - [ ] Timestamp (relative: "2h ago")
  - [ ] Post content (rich text rendered)
  - [ ] Media (images, videos if present)
  - [ ] Like count with heart icon
  - [ ] Comment count with comment icon
  - [ ] Share button

### AC2: Like Toggle

- [ ] Click the like button on a post
- [ ] Verify like count increments immediately (optimistic)
- [ ] Verify heart fills with color
- [ ] Check that post author earns 2 points (via their profile)

### AC3: Unlike Toggle

- [ ] Click like again on a post you've liked
- [ ] Verify like is removed (toggle behavior)
- [ ] Verify count decrements
- [ ] Verify heart unfills

### AC4: Post Detail Navigation

- [ ] Click the post content area (not buttons)
- [ ] Verify navigation to post detail page
- [ ] Verify URL updates to `/posts/[postId]`

### AC5: Real-time Updates

- [ ] Have another user create a new post in the same space
- [ ] Verify "New posts" banner appears at top
- [ ] Click the banner
- [ ] Verify it scrolls to and reveals new posts

### AC6: Pinned Post Display

- [ ] View a space with a pinned post
- [ ] Verify pinned post shows pin icon
- [ ] Verify pinned post appears at top of feed (sorted by pin date)

---

## Story 2.5: Comment System with Nested Replies

**Role Required: Member**

### AC1: Comment Section Display

- [ ] View a post detail page
- [ ] Click "Comment" or the comment count
- [ ] Verify comment section expands
- [ ] Verify existing comments are sorted by newest first
- [ ] Verify comment input field is visible

### AC2: Submit Comment

- [ ] Submit a comment
- [ ] Verify comment appears immediately (optimistic UI)
- [ ] Verify comment count updates
- [ ] Verify you earn 5 points (check profile)
- [ ] Verify post author receives notification (if you're not the author)

### AC3: Reply to Comment

- [ ] Click "Reply" on a comment
- [ ] Verify nested input appears below that comment
- [ ] Submit a reply
- [ ] Verify reply is indented when posted

### AC4: Nested Display

- [ ] View comments that have replies
- [ ] Verify replies are nested up to 2 levels
- [ ] Reply to a reply (3rd level)
- [ ] Verify deeper reply is flattened to level 2

### AC5: Own Comment Actions

- [ ] View a comment you own
- [ ] Verify you see edit and delete options in dropdown menu

### AC6: Delete Comment

- [ ] Click delete on your comment
- [ ] Verify content is replaced with "[deleted]"
- [ ] Verify comment structure is preserved for context

### AC7: Like Comments

- [ ] Click like on a comment
- [ ] Verify like count increments
- [ ] Verify comment author earns 2 points

---

## Story 2.6: Edit and Delete Own Posts

**Role Required: Member**

### AC1: More Menu Display

- [ ] View your own post
- [ ] Click the more menu (...)
- [ ] Verify "Edit" and "Delete" options are shown

### AC2: Edit Mode Activation

- [ ] Click "Edit"
- [ ] Verify post content becomes editable in Tiptap
- [ ] Verify "Save" and "Cancel" buttons appear
- [ ] Verify notice about "(edited)" indicator is shown

### AC3: Save Edits

- [ ] Make changes to the post
- [ ] Click Save
- [ ] Verify post updates immediately
- [ ] Verify "(edited)" appears next to timestamp

### AC4: Cancel Edit

- [ ] Start editing a post
- [ ] Make some changes
- [ ] Click "Cancel"
- [ ] Verify changes are discarded
- [ ] Verify post returns to original content
- [ ] Verify edit mode closes

### AC5: Delete Confirmation

- [ ] Click "Delete" on your post
- [ ] Verify confirmation dialog appears
- [ ] Verify message says "Delete this post? This cannot be undone."
- [ ] Verify "Delete" and "Cancel" buttons are present

### AC6: Soft Delete

- [ ] Confirm delete
- [ ] Verify post is soft-deleted (disappears from feed)
- [ ] Verify comments are preserved

### AC7: Admin Recovery

**Role Required: Admin**

- [ ] Navigate to `/admin/moderation`
- [ ] Verify deleted posts are visible
- [ ] Verify restore option is available
- [ ] Click restore on a deleted post
- [ ] Verify post reappears in feed

---

## Story 2.7: Pin Posts to Space Top

**Role Required: Moderator or Admin**

### AC1: Pin Option for Moderators

- [ ] Log in as moderator or admin
- [ ] Click the more menu on any post
- [ ] Verify "Pin to top" option is visible

### AC2: Pin Post Action

- [ ] Click "Pin to top"
- [ ] Verify post moves to top of space feed
- [ ] Verify post shows a pin icon
- [ ] Verify post remains at top regardless of sort order

### AC3: Unpin Option

- [ ] View a pinned post
- [ ] Click the more menu
- [ ] Verify "Unpin" option is shown instead of "Pin to top"

### AC4: Unpin Post Action

- [ ] Click "Unpin" on a pinned post
- [ ] Verify post returns to chronological position
- [ ] Verify pin icon is removed

### AC5: Multiple Pinned Posts

- [ ] Pin multiple posts (up to 3)
- [ ] Verify they appear at top sorted by pin date (newest pin first)

### AC6: Pin Limit Enforcement

- [ ] Ensure a space has 3 pinned posts
- [ ] Try to pin a 4th post
- [ ] Verify error message indicates limit reached
- [ ] Verify suggestion to unpin an existing post

### AC7: Visual Pin Indicator

- [ ] View a pinned post
- [ ] Verify "Pinned" badge appears next to author info
- [ ] Verify post has subtle highlighted styling (green border/background)

**Role: Member**

- [ ] Log in as regular member
- [ ] Click more menu on a post
- [ ] Verify pin/unpin options are NOT visible

---

## Story 2.8: Activity Feed Aggregation

**Role Required: Member**

### AC1: Activity Feed Display

- [ ] Navigate to community home page
- [ ] Verify activity feed loads with posts from all accessible spaces
- [ ] Verify posts are sorted by most recent
- [ ] Verify each post shows the space name as a link

### AC2: Infinite Scroll Pagination

- [ ] Scroll to the bottom of the activity feed
- [ ] Verify additional posts load automatically
- [ ] Verify loading indicator shows during fetch

### AC3: Filter Tabs

- [ ] Click "All" tab - verify all posts shown (default)
- [ ] Click "Following" tab - verify only posts from people you follow
- [ ] Click "Popular" tab - verify posts sorted by engagement

### AC4: Space Name Link

- [ ] View a post in the activity feed
- [ ] Click the space name shown on the post
- [ ] Verify navigation to that space's feed

### AC5: New Posts Indicator

- [ ] Scroll down in the activity feed
- [ ] Have another user create a new post
- [ ] Verify "New posts" indicator appears at top
- [ ] Click it
- [ ] Verify new content loads without losing scroll position

### AC6: Permission Filtering

- [ ] Create a paid-tier-only space with posts (as admin)
- [ ] Log in as member without paid tier
- [ ] Verify those posts do NOT appear in activity feed

### AC7: Post Enhancement

- [ ] Verify all post features work in activity feed:
  - [ ] Like/unlike
  - [ ] Comment count link (navigates to post)
  - [ ] Author level badge
  - [ ] Pinned indicator (if pinned)
  - [ ] Edited indicator (if edited)

---

## Story 2.9: Global Search

**Role Required: Member**

### AC1: Command Palette Trigger

- [ ] Press `Cmd+K` (Mac) or `Ctrl+K` (Windows)
- [ ] Verify command palette modal opens
- [ ] Close and click the search icon
- [ ] Verify command palette opens

### AC2: Search Input with Debounce

- [ ] Open command palette
- [ ] Type a search query
- [ ] Verify results update as you type (after ~300ms debounce)

### AC3: Categorized Results

- [ ] Search for a query that matches multiple types
- [ ] Verify results are organized by category:
  - [ ] Posts (title and content matches)
  - [ ] Members (name matches)
  - [ ] Spaces (name and description matches)
  - [ ] Courses (title matches) - if courses exist
  - [ ] Events (title matches) - if events exist

### AC4: Result Preview Text

- [ ] View search results
- [ ] Verify each result shows relevant preview text
- [ ] Verify matching term is highlighted in preview

### AC5: Result Navigation

- [ ] Click a search result
- [ ] Verify navigation to that content
- [ ] Verify palette closes after navigation

### AC6: Keyboard Navigation

- [ ] Open command palette and search
- [ ] Press arrow keys up/down - verify selection moves
- [ ] Press Enter - verify selected result opens
- [ ] Open palette again, press Escape - verify palette closes

### AC7: Empty State

- [ ] Search for a query with no matches (e.g., "xyznonexistent123")
- [ ] Verify "No results for [query]" message appears

### AC8: Permission Filtering

- [ ] Create content in a restricted space
- [ ] Log in as user without access
- [ ] Search for that content
- [ ] Verify content does NOT appear in results

### AC9: Recent Searches

- [ ] Perform a search and select a result
- [ ] Close palette
- [ ] Open palette again with empty query
- [ ] Verify recent searches are shown
- [ ] Click a recent search to re-execute

### AC10: Loading State

- [ ] Open command palette
- [ ] Type a search query
- [ ] Verify loading indicator appears while results load

---

## Cross-Cutting Concerns

### Performance

- [ ] All actions complete within reasonable time (<1 second for most)
- [ ] No noticeable lag when navigating between spaces
- [ ] Search returns results quickly

### Real-time Updates

- [ ] Changes made by one user reflect for other users without refresh
- [ ] New posts, comments, likes update in real-time

### Mobile Responsiveness

- [ ] Test all features on mobile viewport (<768px)
- [ ] Verify touch targets are adequate (44px minimum)
- [ ] Verify bottom navigation works correctly

### Error Handling

- [ ] Network errors show appropriate error messages
- [ ] Invalid actions show clear error feedback
- [ ] Toast notifications appear for success/error states

---

## Test Sign-Off

| Tester Name | Date | Role Tested | Pass/Fail | Notes |
| ----------- | ---- | ----------- | --------- | ----- |
|             |      | Admin       |           |       |
|             |      | Moderator   |           |       |
|             |      | Member      |           |       |

---

## Issues Found

| ID  | Story | Description | Severity | Status |
| --- | ----- | ----------- | -------- | ------ |
|     |       |             |          |        |
