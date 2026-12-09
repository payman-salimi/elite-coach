// The HTTP side: the MCP endpoint, the protected resource metadata Claude uses to find the
// sign-in server, and a health check. Stateless: every POST /mcp gets a fresh server, and
// answers come back as plain JSON (Firebase Hosting buffers responses, so no event streams).
import express, { type Request, type Response } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { bearerToken, type Person, type Verifier } from "./auth.js";
import type { Guides } from "./guides.js";
import type { Store } from "./store.js";
import { buildServer, SERVER_NAME, SERVER_VERSION } from "./tools.js";

export interface AppConfig {
  /** Public origin of this server, e.g. https://coach.chezwoody.com */
  publicUrl: string;
  /** Supabase Auth issuer, e.g. https://<ref>.supabase.co/auth/v1 */
  authServer: string;
  verify: Verifier;
  storeFor: (person: Person) => Store;
  guides: Guides;
  docsUrl?: string;
}

export function createApp(cfg: AppConfig) {
  const origin = cfg.publicUrl.replace(/\/+$/, "");
  const resource = `${origin}/mcp`;
  const metadataUrl = `${origin}/.well-known/oauth-protected-resource/mcp`;
  const metadata = {
    resource,
    authorization_servers: [cfg.authServer],
    bearer_methods_supported: ["header"],
    // Only "email": "openid" needs the project on asymmetric signing keys, and database access
    // doesn't depend on scopes anyway (the database rules decide).
    scopes_supported: ["email"],
    resource_name: "Elite Coach",
    ...(cfg.docsUrl ? { resource_documentation: cfg.docsUrl } : {}),
  };

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", true);

  const sendMetadata = (_req: Request, res: Response) => {
    res.set("Cache-Control", "public, max-age=3600").json(metadata);
  };
  app.get("/.well-known/oauth-protected-resource", sendMetadata);
  app.get("/.well-known/oauth-protected-resource/mcp", sendMetadata);
  // Not /healthz: Google's front end answers that path itself on Cloud Run and Firebase Hosting.
  app.get("/health", (_req, res) => {
    res.json({ ok: true, name: SERVER_NAME, version: SERVER_VERSION });
  });

  // The members list (name, joined, last day used) is updated at most once an hour per
  // person, here rather than in a tool, so the reading tools change nothing.
  const visits = new Map<string, number>();
  const noteVisit = (userId: string, store: Store) => {
    const now = Date.now();
    if (now - (visits.get(userId) ?? 0) < 3_600_000) return;
    if (visits.size >= 10_000) visits.clear();
    visits.set(userId, now);
    store.touchMember(null).catch(() => visits.delete(userId));
  };

  const challenge = (res: Response, error?: "invalid_token") => {
    const parts = [`resource_metadata="${metadataUrl}"`];
    if (error) parts.unshift(`error="${error}"`);
    res
      .status(401)
      .set("WWW-Authenticate", `Bearer ${parts.join(", ")}`)
      .json({ jsonrpc: "2.0", error: { code: -32001, message: "Sign in to Elite Coach to continue." }, id: null });
  };

  app.post("/mcp", express.json({ limit: "1mb" }), async (req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    const token = bearerToken(req.get("authorization"));
    if (!token) return challenge(res);
    const person = await cfg.verify(token);
    if (!person) return challenge(res, "invalid_token");

    const store = cfg.storeFor(person);
    noteVisit(person.userId, store);
    const server = buildServer({ store, guides: cfg.guides });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      // The SDK reads req.auth and hands it to tools as extra.authInfo.
      (req as Request & { auth?: unknown }).auth = {
        token: person.token,
        clientId: person.clientId ?? "",
        scopes: [],
        expiresAt: person.expiresAt,
        extra: { userId: person.userId },
      };
      await transport.handleRequest(req, res, req.body);
    } catch (e) {
      console.error("mcp request failed", e instanceof Error ? e.message : e);
      if (!res.headersSent) {
        res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Something went wrong. Try again." }, id: null });
      }
    }
  });

  const notAllowed = (_req: Request, res: Response) => {
    res
      .status(405)
      .set("Allow", "POST")
      .json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed." }, id: null });
  };
  app.get("/mcp", notAllowed);
  app.delete("/mcp", notAllowed);

  return app;
}
