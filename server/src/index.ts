// Starts the Elite Coach MCP server. Settings come from the environment:
//   SUPABASE_URL              https://<ref>.supabase.co
//   SUPABASE_PUBLISHABLE_KEY  the project's publishable (or legacy anon) key; not a secret
//   PUBLIC_URL                https://coach.chezwoody.com
//   PORT                      set by Cloud Run (default 8080)
import { createApp } from "./app.js";
import { supabaseVerifier } from "./auth.js";
import { loadGuides } from "./guides.js";
import { SupabaseStore } from "./store.js";

function need(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    console.error(`Missing setting ${name}.`);
    process.exit(1);
  }
  return v;
}

const supabaseUrl = need("SUPABASE_URL").replace(/\/+$/, "");
const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || need("SUPABASE_ANON_KEY");
const publicUrl = need("PUBLIC_URL");
const port = Number(process.env.PORT ?? 8080);

const guides = loadGuides();
const app = createApp({
  publicUrl,
  authServer: `${supabaseUrl}/auth/v1`,
  verify: supabaseVerifier(supabaseUrl, key),
  storeFor: (person) => new SupabaseStore(supabaseUrl, key, person.token),
  guides,
  docsUrl: `${publicUrl.replace(/\/+$/, "")}/`,
});

app.listen(port, () => {
  console.log(`Elite Coach MCP server on port ${port}, ${guides.size} guide topics`);
});
