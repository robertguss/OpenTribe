/**
 * Admin Layout
 *
 * Server-side protected layout that verifies admin role.
 * Authentication is checked by middleware, admin role is verified here.
 */

import { redirect } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { getToken } from "@/lib/auth-server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Get authentication token for server-side Convex call
  const token = await getToken();

  // If no token, redirect to login (shouldn't happen due to middleware)
  if (!token) {
    redirect("/login?redirect=/admin");
  }

  // Verify admin role server-side
  let adminProfile;
  try {
    adminProfile = await fetchQuery(
      api.members.queries.requireAdminAuth,
      {},
      { token }
    );
  } catch {
    // Auth error (not logged in, session expired, etc.) - redirect to login
    redirect("/login?redirect=/admin");
  }

  // Not an admin or no profile - redirect to home
  if (!adminProfile) {
    redirect("/");
  }

  // Admin verified - render children
  return <>{children}</>;
}
