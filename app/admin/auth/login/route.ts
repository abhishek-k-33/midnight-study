import { connection, type NextRequest } from "next/server";
import { startLogin } from "@/lib/admin/auth-routes";

/**
 * Start GitHub sign-in (PKCE). `connection()` first: with Cache Components a
 * GET handler is prerendered unless it reads request data, and this answer
 * must never be baked in at build time (docs: guides/migrating-to-cache-
 * components.md "Route Handlers (GET)").
 */
export async function GET(request: NextRequest) {
  await connection();
  return startLogin(request);
}
