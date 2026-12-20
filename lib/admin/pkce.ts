/**
 * PKCE helpers (RFC 7636), pure: Web Crypto only, no Next, no Node APIs.
 *
 * - verifier: 56 random bytes as hex = 112 chars, inside RFC 7636's 43–128
 *   and its unreserved charset ([A-Z a-z 0-9 - . _ ~]).
 * - challenge: base64url(SHA-256(verifier)) without padding ("S256").
 */

export const VERIFIER_BYTES = 56;
/** RFC 7636 §4.1: 43–128 chars from the unreserved set. */
export const VERIFIER_RE = /^[A-Za-z0-9\-._~]{43,128}$/;

export function newVerifier(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(VERIFIER_BYTES));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function challengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

function base64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
