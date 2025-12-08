"use client";

import { useState, memo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Pin, Trash2 } from "lucide-react";
import { LevelBadge } from "@/components/gamification/LevelBadge";
import { PostActions } from "./PostActions";
import { PostContent } from "./PostContent";
import { EditPostDialog } from "./EditPostDialog";
import { DeletePostDialog } from "./DeletePostDialog";
import { cn } from "@/lib/utils";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

interface Post {
  _id: Id<"posts">;
  _creationTime: number;
  spaceId: Id<"spaces">;
  authorId: Id<"users">;
  authorName: string;
  authorAvatar?: string;
  authorLevel?: number;
  title?: string;
  content: string;
  contentHtml: string;
  likeCount: number;
  commentCount: number;
  pinnedAt?: number;
  editedAt?: number;
  createdAt: number;
  hasLiked?: boolean;
}

interface PostCardProps {
  post: Post;
  showActions?: boolean;
  isOwn?: boolean;
  isModerator?: boolean;
}

/**
 * PostCard component - memoized to prevent unnecessary re-renders
 * that would cause embedded videos to flash during scroll.
 */
export const PostCard = memo(function PostCard({
  post,
  showActions = true,
  isOwn = false,
  isModerator = false,
}: PostCardProps) {
  const router = useRouter();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const isPinned = !!post.pinnedAt;
  const isEdited = !!post.editedAt;

  // Pin/Unpin mutations
  const pinPost = useMutation(api.posts.mutations.pinPost);
  const unpinPost = useMutation(api.posts.mutations.unpinPost);

  // Handle pin action
  const handlePin = async () => {
    setIsPinning(true);
    try {
      await pinPost({ postId: post._id });
      toast.success("Post pinned to top");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to pin post";
      toast.error(message);
    } finally {
      setIsPinning(false);
    }
  };

  // Handle unpin action
  const handleUnpin = async () => {
    setIsPinning(true);
    try {
      await unpinPost({ postId: post._id });
      toast.success("Post unpinned");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to unpin post";
      toast.error(message);
    } finally {
      setIsPinning(false);
    }
  };

  // Get author initials for avatar fallback
  const initials = post.authorName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Navigate to post detail page when clicking content (memoized to prevent re-renders)
  const handleContentClick = useCallback(() => {
    router.push(`/posts/${post._id}`);
  }, [router, post._id]);

  return (
    <>
      <Card
        className={cn("group", isPinned && "border-primary/20 bg-primary/5")}
      >
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                {post.authorAvatar && (
                  <AvatarImage src={post.authorAvatar} alt={post.authorName} />
                )}
                <AvatarFallback className="text-sm">{initials}</AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{post.authorName}</span>
                  {post.authorLevel && (
                    <LevelBadge level={post.authorLevel} size="sm" />
                  )}
                  {isPinned && (
                    <Badge variant="secondary" className="gap-1 text-xs">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground text-xs">
                  {formatDistanceToNow(post.createdAt, { addSuffix: true })}
                  {isEdited && " (edited)"}
                </p>
              </div>
            </div>
            {(isOwn || isModerator) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 opacity-0 transition-opacity group-hover:opacity-100"
                    disabled={isPinning}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">More options</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {/* Pin/Unpin for moderators */}
                  {isModerator && (
                    <>
                      {isPinned ? (
                        <DropdownMenuItem
                          onClick={handleUnpin}
                          disabled={isPinning}
                        >
                          <Pin className="mr-2 h-4 w-4" />
                          Unpin
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onClick={handlePin}
                          disabled={isPinning}
                        >
                          <Pin className="mr-2 h-4 w-4" />
                          Pin to top
                        </DropdownMenuItem>
                      )}
                      {isOwn && <DropdownMenuSeparator />}
                    </>
                  )}

                  {/* Edit/Delete for owner */}
                  {isOwn && (
                    <>
                      <DropdownMenuItem
                        onClick={() => setIsEditDialogOpen(true)}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setIsDeleteDialogOpen(true)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Title if present */}
          {post.title && (
            <h3
              className="mb-2 cursor-pointer text-lg font-semibold hover:underline"
              onClick={handleContentClick}
            >
              {post.title}
            </h3>
          )}

          {/* Render HTML content - memoized to prevent video flicker on scroll */}
          <PostContent
            contentHtml={post.contentHtml}
            onClick={handleContentClick}
          />

          {/* Action bar */}
          {showActions && (
            <PostActions
              postId={post._id}
              likeCount={post.likeCount}
              commentCount={post.commentCount}
              hasLiked={post.hasLiked}
              className="mt-4 border-t pt-3"
            />
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      {isOwn && (
        <EditPostDialog
          postId={post._id}
          initialContent={post.content}
          isOpen={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
        />
      )}

      {/* Delete Dialog */}
      {isOwn && (
        <DeletePostDialog
          postId={post._id}
          isOpen={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        />
      )}
    </>
  );
});
