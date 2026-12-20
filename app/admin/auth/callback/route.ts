import { connection, type NextRequest } from "next/server";
import { finishLogin } from "@/lib/admin/auth-routes";

/** Supabase sends the browser back here with ?code= (or ?error=). Never prerendered. */
export async function GET(request: NextRequest) {
  await connection();
  return finishLogin(request);
}
