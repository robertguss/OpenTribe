"use client";

import * as React from "react";
import Link from "next/link";
import {
  MessageCircle,
  Home,
  BookOpen,
  Calendar,
  Users,
  Star,
  Heart,
  Lightbulb,
  Code,
  Trophy,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Id } from "@/convex/_generated/dataModel";

// Explicit icon map for reliable bundling
const iconMap: Record<string, LucideIcon> = {
  Home,
  MessageCircle,
  BookOpen,
  Calendar,
  Users,
  Star,
  Heart,
  Lightbulb,
  Code,
  Trophy,
};

// Check if a string is likely an emoji
function isLikelyEmoji(str: string): boolean {
  if (!str || str.length === 0) return false;
  const codePoint = str.codePointAt(0);
  if (!codePoint) return false;
  return (
    (codePoint >= 0x1f300 && codePoint <= 0x1f9ff) ||
    (codePoint >= 0x2600 && codePoint <= 0x26ff) ||
    (codePoint >= 0x2700 && codePoint <= 0x27bf) ||
    (codePoint >= 0x1f600 && codePoint <= 0x1f64f) ||
    (codePoint >= 0x1f680 && codePoint <= 0x1f6ff)
  );
}

interface SpaceNavItemProps {
  spaceId: Id<"spaces">;
  name: string;
  icon?: string;
  hasUnread: boolean;
  isActive: boolean;
}

/**
 * Render a space icon - either emoji or Lucide icon
 */
function SpaceIcon({ icon }: { icon?: string }) {
  // If no icon, use default
  if (!icon) {
    return <MessageCircle className="h-4 w-4" />;
  }

  // Check if it's a known Lucide icon name
  const IconComponent = iconMap[icon];
  if (IconComponent) {
    return <IconComponent className="h-4 w-4" />;
  }

  // Check if it's an emoji
  if (isLikelyEmoji(icon)) {
    return <span className="text-sm">{icon}</span>;
  }

  // Fallback to default icon
  return <MessageCircle className="h-4 w-4" />;
}

/**
 * Individual space item in the sidebar navigation.
 *
 * Displays the space icon, name, and unread indicator dot.
 * Uses UX spec colors for active and hover states.
 */
export function SpaceNavItem({
  spaceId,
  name,
  icon,
  hasUnread,
  isActive,
}: SpaceNavItemProps) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        className={cn(
          "transition-colors duration-150 ease-out",
          // Active state: green background per UX spec (#E8F0EA)
          isActive && "bg-[#E8F0EA] text-[#4A7C59] hover:bg-[#E8F0EA]",
          // Hover state: subtle green tint per UX spec (#F4F8F5)
          !isActive && "hover:bg-[#F4F8F5]"
        )}
        tooltip={name}
      >
        <Link
          href={`/spaces/${spaceId}`}
          className="flex w-full items-center gap-2"
        >
          <SpaceIcon icon={icon} />
          <span className="flex-1 truncate">{name}</span>
          {hasUnread && (
            <span
              className="h-2 w-2 flex-shrink-0 rounded-full bg-[#4A7C59]"
              aria-label="Unread posts"
            />
          )}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
