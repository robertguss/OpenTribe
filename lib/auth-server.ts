/**
 * Server-side authentication helper for Next.js.
 *
 * Provides token retrieval for authenticated server-side Convex calls.
 */

import { createAuth } from "@/convex/auth";
import { getToken as getTokenNextjs } from "@convex-dev/better-auth/nextjs";

/**
 * Get the authentication token for server-side Convex calls.
 *
 * Use this in Server Actions, Route Handlers, or server components
 * to make authenticated calls to Convex.
 */
export const getToken = () => {
  return getTokenNextjs(createAuth);
};
