// Checks the bearer token on every request: a Supabase access token for the signed-in person,
// issued by Supabase's OAuth server after they approved the connector on the consent page.
import { createClient } from "@supabase/supabase-js";

export interface Person {
  userId: string;
  token: string;
  clientId: string | null;
  expiresAt: number;
}

export type Verifier = (token: string) => Promise<Person | null>;

/** Verifies Supabase access tokens: signature, expiry, issuer, audience and role. */
export function supabaseVerifier(supabaseUrl: string, publishableKey: string): Verifier {
  const auth = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }).auth;
  const issuer = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1`;
  return async (token) => {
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
}

export function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const m = /^Bearer\s+([A-Za-z0-9._~+/-]+=*)\s*$/i.exec(header);
  return m ? m[1] : null;
}
