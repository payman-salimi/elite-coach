// Checks the bearer token on every request: a Supabase access token for the signed-in person,
// issued by Supabase's OAuth server after they approved the connector on the consent page.
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export interface Person {
  userId: string;
  token: string;
  clientId: string | null;
  expiresAt: number;
}

export type Verifier = (token: string) => Promise<Person | null>;

const GOOD_TTL_MS = 5 * 60_000;
const BAD_TTL_MS = 60_000;
const CACHE_MAX = 5_000;

/** The token's header, if it looks like a JWT at all. */
function jwtHeader(token: string): { alg?: string; kid?: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) return null;
  try {
    const h = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    return typeof h === "object" && h !== null ? h : null;
  } catch {
    return null;
  }
}

/**
 * Verifies Supabase access tokens: signature, expiry, issuer, audience and role. Tokens that
 * aren't JWTs, or use an algorithm Supabase doesn't, are refused without calling Supabase.
 * Results are cached briefly (good ones up to 5 minutes, never past expiry; bad ones for a
 * minute), so a client repeating a token doesn't cost a round trip each time. With
 * asymmetricOnly, HS256 tokens are refused outright (set it once the project uses
 * asymmetric signing keys).
 */
export function supabaseVerifier(
  supabaseUrl: string,
  publishableKey: string,
  opts: { asymmetricOnly?: boolean } = {},
): Verifier {
  const auth = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }).auth;
  const issuer = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1`;
  const algs = new Set(opts.asymmetricOnly ? ["RS256", "ES256"] : ["RS256", "ES256", "HS256"]);
  const good = new Map<string, { person: Person; until: number }>();
  const bad = new Map<string, number>();
  const remember = <V,>(m: Map<string, V>, k: string, v: V) => {
    if (m.size >= CACHE_MAX) m.clear();
    m.set(k, v);
  };

  const check = async (token: string): Promise<Person | null> => {
    const header = jwtHeader(token);
    if (!header || !header.alg || !algs.has(header.alg)) return null;
    try {
      const { data, error } = await auth.getClaims(token);
      if (error || !data?.claims) return null;
      const c = data.claims as Record<string, unknown>;
      const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
      if (c.iss !== issuer || !aud.includes("authenticated") || c.role !== "authenticated") return null;
      if (typeof c.sub !== "string" || typeof c.exp !== "number" || c.exp * 1000 <= Date.now()) return null;
      if (c.is_anonymous === true) return null;
      return {
        userId: c.sub,
        token,
        clientId: typeof c.client_id === "string" ? c.client_id : null,
        expiresAt: c.exp,
      };
    } catch {
      return null;
    }
  };

  return async (token) => {
    const key = createHash("sha256").update(token).digest("hex");
    const now = Date.now();
    const hit = good.get(key);
    if (hit && hit.until > now) return hit.person;
    if ((bad.get(key) ?? 0) > now) return null;
    const person = await check(token);
    if (person) remember(good, key, { person, until: Math.min(now + GOOD_TTL_MS, person.expiresAt * 1000) });
    else remember(bad, key, now + BAD_TTL_MS);
    return person;
  };
}

export function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const m = /^Bearer\s+([A-Za-z0-9._~+/-]+=*)\s*$/i.exec(header);
  return m ? m[1] : null;
}
