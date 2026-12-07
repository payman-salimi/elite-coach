import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import type { Person } from "../src/auth.js";
import { loadGuides } from "../src/guides.js";
import { MemoryStore } from "../src/store.js";

const example = JSON.parse(
  readFileSync(join(__dirname, "..", "..", "plugins", "coach-elite", "skills", "coach", "assets", "week-example.json"), "utf8"),
);

const stores = new Map<string, MemoryStore>();
const people: Record<string, Person> = {
  "token-sam": { userId: "sam", token: "token-sam", clientId: "claude", expiresAt: 9e9 },
  "token-ali": { userId: "ali", token: "token-ali", clientId: "claude", expiresAt: 9e9 },
  "token-zoe": { userId: "zoe", token: "token-zoe", clientId: "claude", expiresAt: 9e9 },
  "token-out": { userId: "out", token: "token-out", clientId: "claude", expiresAt: 9e9 },
  "token-bad": { userId: "bad", token: "token-bad", clientId: "claude", expiresAt: 9e9 },
};
const storeOf = (id: string) => {
  if (!stores.has(id)) {
    const store = new MemoryStore(id !== "out");
    // "bad" stands in for a database that fails in a way the store doesn't expect.
    if (id === "bad") store.get = async () => { throw new Error("connection reset: secret-host:5432"); };
    stores.set(id, store);
  }
  return stores.get(id)!;
};

let http: Server;
let base: string;

beforeAll(async () => {
  const app = createApp({
    publicUrl: "https://coach.example.test",
    authServer: "https://ref.supabase.test/auth/v1",
    verify: async (t) => people[t] ?? null,
    storeFor: (p) => storeOf(p.userId),
    guides: loadGuides(),
  });
  http = app.listen(0);
  await new Promise((r) => http.once("listening", r));
  base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => http.close(() => r())));
beforeEach(() => stores.clear());

async function connect(token = "token-sam") {
  const client = new Client({ name: "test", version: "1" });
  const transport = new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
  await client.connect(transport);
  return client;
}

async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  const r = (await client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean };
  const text = r.content[0].text;
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* plain text */
  }
  return { text, json, isError: r.isError === true };
}

describe("http", () => {
  it("asks for sign-in without a token, pointing to the metadata", async () => {
    const r = await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    expect(r.status).toBe(401);
    expect(r.headers.get("www-authenticate")).toBe(
      'Bearer resource_metadata="https://coach.example.test/.well-known/oauth-protected-resource/mcp"',
    );
  });

  it("rejects a bad token", async () => {
    const r = await fetch(`${base}/mcp`, { method: "POST", headers: { authorization: "Bearer nope" }, body: "{}" });
    expect(r.status).toBe(401);
    expect(r.headers.get("www-authenticate")).toContain('error="invalid_token"');
  });

  it("serves protected resource metadata at both addresses", async () => {
    for (const path of ["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"]) {
      const m = await (await fetch(base + path)).json();
      expect(m.resource).toBe("https://coach.example.test/mcp");
      expect(m.authorization_servers).toEqual(["https://ref.supabase.test/auth/v1"]);
    }
  });

  it("refuses GET on /mcp (no event stream)", async () => {
    const r = await fetch(`${base}/mcp`, { headers: { authorization: "Bearer token-sam" } });
    expect(r.status).toBe(405);
  });
});

describe("tools", () => {
  it("lists every tool with a title and read/write hints, and sends instructions", async () => {
    const c = await connect();
    expect(c.getInstructions()).toContain("get_memory");
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(
      [
        "add_decision", "add_history", "forget", "get_guide", "get_memory", "get_week", "list_history",
        "log_sets", "log_weigh_in", "remove_decision", "save_preferences", "save_profile", "save_week", "set_next",
      ].sort(),
    );
    for (const t of tools) {
      expect(t.annotations?.title, t.name).toBeTruthy();
      expect(typeof t.annotations?.readOnlyHint, t.name).toBe("boolean");
      expect(typeof t.annotations?.destructiveHint, t.name).toBe("boolean");
    }
    const destructive = tools.filter((t) => t.annotations?.destructiveHint).map((t) => t.name).sort();
    expect(destructive).toEqual([
      "forget", "log_sets", "log_weigh_in", "remove_decision", "save_preferences", "save_profile", "save_week", "set_next",
    ]);
  });

  it("returns the guide index and guides, with plugin paths turned into topics", async () => {
    const c = await connect();
    const index = await call(c, "get_guide");
    expect(index.text).toContain("hypertrophy");
    const coach = await call(c, "get_guide", { topic: "coach" });
    expect(coach.text).toContain("# Guide: coach");
    expect(coach.text).not.toMatch(/\$\{CLAUDE_PLUGIN_ROOT\}\/[\w./-]+\.md/);
    const missing = await call(c, "get_guide", { topic: "hyper" });
    expect(missing.isError).toBe(true);
    expect(missing.text).toContain("hypertrophy");
  });

  it("runs a first week end to end", async () => {
    const c = await connect();
    expect((await call(c, "get_memory")).json.new_person).toBe(true);

    await call(c, "save_profile", { profile: { name: "Sam", weight_kg: 72, injuries: [{ area: "knee" }] } });
    const merged = await call(c, "save_profile", { profile: { weight_kg: 71, injuries: null } });
    expect(merged.json.profile).toMatchObject({ name: "Sam", weight_kg: 71 });
    expect(merged.json.profile.injuries).toBeUndefined();

    await call(c, "save_preferences", { preferences: { units: "metric", training_days: ["Mon", "Wed"] } });
    await call(c, "add_decision", { decision: "No barbell back squat", reason: "Left knee", date: "2026-12-04" });
    const h1 = await call(c, "add_history", { type: "intake", summary: "First intake", date: "2026-12-04" });
    const h2 = await call(c, "add_history", { type: "intake", summary: "Second", date: "2026-12-04" });
    expect([h1.json.saved, h2.json.saved]).toEqual(["h-2026-12-04-intake", "h-2026-12-04-intake-2"]);

    const bad = structuredClone(example);
    bad.week.end = "2030-01-01";
    const refused = await call(c, "save_week", { week: bad });
    expect(refused.isError).toBe(true);
    expect(refused.text).toContain("week: end must be 6 days after start");
    expect((await call(c, "get_week")).text).toBe("No weeks saved yet.");

    const saved = await call(c, "save_week", { week: example });
    expect(saved.json.start).toBe(example.week.start);

    await call(c, "log_sets", { week_start: example.week.start, sets: { "Mon-0-0": true } });
    const logged = await call(c, "log_sets", { week_start: example.week.start, grocery: { "Produce|Spinach": true } });
    expect(logged.json.log.sets).toEqual({ "Mon-0-0": true });
    await call(c, "log_weigh_in", { value: 71.4, unit: "kg", date: "2026-12-06" });
    await call(c, "set_next", { items: [{ action: "Plan next week", when: "Sunday" }] });

    const mem = (await call(c, "get_memory")).json;
    expect(mem.new_person).toBe(false);
    expect(mem.decisions).toHaveLength(1);
    expect(mem.history.map((h: any) => h.summary)).toEqual(["First intake", "Second"]);
    expect(mem.latest_week.start).toBe(example.week.start);
    expect(mem.weigh_ins).toEqual([{ date: "2026-12-06", value: 71.4, unit: "kg", source: "claude" }]);
    expect(mem.up_next.items).toHaveLength(1);
    expect(storeOf("sam").members.at(-1)?.name).toBe("Sam");

    const week = (await call(c, "get_week", { start: example.week.start })).json;
    expect(week.week.data.user.name).toBe(example.user.name);
    expect(week.log.grocery).toEqual({ "Produce|Spinach": true });

    expect((await call(c, "remove_decision", { decision: "nope" })).isError).toBe(true);
    expect((await call(c, "remove_decision", { decision: "No barbell back squat" })).json.decisions).toEqual([]);

    const weeksGone = await call(c, "forget", { scope: "weeks", confirm: true });
    expect(weeksGone.json.documents_deleted).toBe(2);
    expect((await call(c, "forget", { scope: "everything", confirm: true })).json.forgot).toBe("everything");
    expect((await call(c, "get_memory")).json.new_person).toBe(true);
  });

  it("refuses forget without confirm", async () => {
    const c = await connect();
    const r = await call(c, "forget", { scope: "everything", confirm: false });
    expect(r.isError).toBe(true);
  });

  it("keeps each person's memory apart", async () => {
    const sam = await connect("token-sam");
    const ali = await connect("token-ali");
    await call(sam, "save_profile", { profile: { name: "Sam" } });
    expect((await call(ali, "get_memory")).json.new_person).toBe(true);
  });

  it("explains when the account isn't invited, but still serves the method", async () => {
    const c = await connect("token-out");
    const r = await call(c, "get_memory");
    expect(r.isError).toBe(true);
    expect(r.text).toContain("invite list");
    expect((await call(c, "get_guide", { topic: "coach" })).isError).toBe(false);
  });

  it("lets someone taken off the invite list still forget everything", async () => {
    const sam = await connect("token-sam");
    await call(sam, "save_profile", { profile: { name: "Sam" } });
    storeOf("sam").access = false;
    expect((await call(sam, "get_memory")).isError).toBe(true);
    const r = await call(sam, "forget", { scope: "everything", confirm: true });
    expect(r.isError).toBe(false);
    expect(storeOf("sam").docs.size).toBe(0);
    expect(storeOf("sam").members).toEqual([]);
  });

  it("keeps same-day history in the order it was added", async () => {
    const c = await connect();
    for (const [type, summary] of [["checkin", "first"], ["note", "second"], ["checkin", "third"]]) {
      await call(c, "add_history", { type, summary, date: "2026-12-06" });
    }
    for (let i = 0; i < 9; i++) await call(c, "add_history", { type: "note", summary: `note ${i}`, date: "2026-12-07" });
    const h = (await call(c, "list_history", { limit: 4 })).json;
    expect(h.total).toBe(12);
    expect(h.entries.map((e: any) => e.summary)).toEqual(["note 5", "note 6", "note 7", "note 8"]);
    const day = (await call(c, "list_history", { limit: 50 })).json.entries.slice(0, 3).map((e: any) => e.summary);
    expect(day).toEqual(["first", "second", "third"]);
  });

  it("asks for the person's date instead of guessing it", async () => {
    const c = await connect();
    expect((await call(c, "log_weigh_in", { value: 70, unit: "kg" })).isError).toBe(true);
    expect((await call(c, "add_history", { type: "note", summary: "hello" })).isError).toBe(true);
  });

  it("records a visit at most once an hour, outside the tools", async () => {
    const c = await connect("token-zoe");
    await call(c, "get_memory");
    await call(c, "get_memory");
    expect(storeOf("zoe").members).toHaveLength(1);
  });

  it("rejects bad dates and keys", async () => {
    const c = await connect();
    expect((await call(c, "log_weigh_in", { value: 70, unit: "kg", date: "2026-02-30" })).isError).toBe(true);
    expect((await call(c, "log_sets", { week_start: "2026-12-07", sets: { "Funday-0-0": true } })).isError).toBe(true);
  });
});

describe("errors", () => {
  it("turns an unexpected failure into plain words, without internal details", async () => {
    const c = await connect("token-bad");
    const r = await call(c, "get_week", { start: "2026-12-07" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("support@chezwoody.com");
    expect(r.text).not.toContain("secret-host");
  });
});
