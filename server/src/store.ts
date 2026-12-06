// Where a person's coach memory lives: one document per id, the same ids and kinds as the
// Coach Hub (plugins/coach-elite/skills/coach/references/memory.md).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const KINDS = ["profile", "preferences", "decisions", "history", "week", "log", "weigh_in", "next"] as const;
export type Kind = (typeof KINDS)[number];

export interface Doc {
  id: string;
  kind: Kind;
  data: Record<string, unknown>;
  updated_at?: string;
}

export interface WeekInfo {
  start: string;
  end: string;
  saved_at: string;
}

/** One person's documents. Every method acts as that person; the database enforces it. */
export interface Store {
  hasAccess(): Promise<boolean>;
  touchMember(name: string | null): Promise<void>;
  get(id: string): Promise<Doc | null>;
  getMany(ids: string[]): Promise<Doc[]>;
  /** History entries, newest first (by date, then when they were added), and the total. */
  history(opts: { limit: number; type?: string }): Promise<{ total: number; entries: Doc[] }>;
  /** Dates of every saved week, oldest first, without the plans themselves. */
  weeks(): Promise<WeekInfo[]>;
  latestWeek(): Promise<Doc | null>;
  /** Weigh-ins, newest first. */
  weighIns(limit: number): Promise<Doc[]>;
  put(doc: Doc): Promise<void>;
  /** Deletes documents by id. Returns how many went. */
  remove(ids: string[]): Promise<number>;
  /**
   * Deletes every document of the given kinds, or everything (and the members row) when kinds
   * is null, whether or not the person still has access. Returns how many documents went.
   */
  forget(kinds: Kind[] | null): Promise<number>;
}

export class StoreError extends Error {}

const COLS = "id, kind, data, updated_at";

/** A Store that reads and writes through Supabase as the signed-in person (their token). */
export class SupabaseStore implements Store {
  private db: SupabaseClient<any, "coach", "coach">;

  constructor(url: string, publishableKey: string, accessToken: string) {
    this.db = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      db: { schema: "coach" },
    });
  }

  private fail(what: string, error: { message: string; code?: string }): never {
    console.error(`coach store: ${what} failed`, { code: error.code, message: error.message });
    if (error.code === "23514") throw new StoreError("That's too large to save. Shorten it and try again.");
    if (error.code === "42501") {
      throw new StoreError("This account doesn't have access to Elite Coach. Ask the coach's owner for an invite.");
    }
    throw new StoreError(`Couldn't ${what} right now. Try again in a moment.`);
  }

  async hasAccess(): Promise<boolean> {
    const { data, error } = await this.db.rpc("has_access");
    if (error) this.fail("check access", error);
    return data === true;
  }

  async touchMember(name: string | null): Promise<void> {
    const { error } = await this.db.rpc("touch_member", { name });
    if (error) this.fail("record the visit", error);
  }

  async get(id: string): Promise<Doc | null> {
    const { data, error } = await this.db.from("documents").select(COLS).eq("id", id).maybeSingle();
    if (error) this.fail("read your coach memory", error);
    return (data as Doc | null) ?? null;
  }

  async getMany(ids: string[]): Promise<Doc[]> {
    if (!ids.length) return [];
    const { data, error } = await this.db.from("documents").select(COLS).in("id", ids);
    if (error) this.fail("read your coach memory", error);
    return (data ?? []) as Doc[];
  }

  async history(opts: { limit: number; type?: string }) {
    let q = this.db.from("documents").select(COLS, { count: "exact" }).eq("kind", "history");
    if (opts.type) q = q.eq("data->>type", opts.type);
    const { data, error, count } = await q
      .order("data->>date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(opts.limit);
    if (error) this.fail("read your history", error);
    return { total: count ?? 0, entries: (data ?? []) as Doc[] };
  }

  async weeks(): Promise<WeekInfo[]> {
    const { data, error } = await this.db
      .from("documents")
      .select("start:data->>start, end:data->>end, saved_at:data->>saved_at")
      .eq("kind", "week")
      .order("id")
      .limit(1000);
    if (error) this.fail("read your weeks", error);
    return (data ?? []) as unknown as WeekInfo[];
  }

  async latestWeek(): Promise<Doc | null> {
    const { data, error } = await this.db
      .from("documents")
      .select(COLS)
      .eq("kind", "week")
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) this.fail("read your weeks", error);
    return (data as Doc | null) ?? null;
  }

  async weighIns(limit: number): Promise<Doc[]> {
    const { data, error } = await this.db
      .from("documents")
      .select(COLS)
      .eq("kind", "weigh_in")
      .order("id", { ascending: false })
      .limit(limit);
    if (error) this.fail("read your weigh-ins", error);
    return (data ?? []) as Doc[];
  }

  async put(doc: Doc): Promise<void> {
    const { error } = await this.db
      .from("documents")
      .upsert({ id: doc.id, kind: doc.kind, data: doc.data }, { onConflict: "user_id,id" });
    if (error) this.fail("save to your coach memory", error);
  }

  async remove(ids: string[]): Promise<number> {
    if (!ids.length) return 0;
    const { count, error } = await this.db.from("documents").delete({ count: "exact" }).in("id", ids);
    if (error) this.fail("delete from your coach memory", error);
    return count ?? 0;
  }

  async forget(kinds: Kind[] | null): Promise<number> {
    const { data, error } = await this.db.rpc("forget", { kinds });
    if (error) this.fail("delete from your coach memory", error);
    return typeof data === "number" ? data : 0;
  }
}

/** An in-memory Store for tests and local trials. */
export class MemoryStore implements Store {
  docs = new Map<string, Doc & { seq: number }>();
  members: { name: string | null; at: Date }[] = [];
  private seq = 0;
  constructor(public access = true) {}

  private all(kind?: Kind) {
    return [...this.docs.values()].filter((d) => !kind || d.kind === kind);
  }
  private out(d: Doc & { seq?: number }): Doc {
    const { seq: _seq, ...rest } = structuredClone(d);
    return rest;
  }
  async hasAccess() {
    return this.access;
  }
  async touchMember(name: string | null) {
    if (!this.access) throw new StoreError("No access");
    this.members.push({ name, at: new Date() });
  }
  async get(id: string) {
    if (!this.access) return null;
    const d = this.docs.get(id);
    return d ? this.out(d) : null;
  }
  async getMany(ids: string[]) {
    if (!this.access) return [];
    return ids.flatMap((id) => (this.docs.has(id) ? [this.out(this.docs.get(id)!)] : []));
  }
  async history(opts: { limit: number; type?: string }) {
    const list = this.all("history")
      .filter((d) => !opts.type || d.data.type === opts.type)
      .sort((a, b) => String(b.data.date ?? "").localeCompare(String(a.data.date ?? "")) || b.seq - a.seq);
    return { total: list.length, entries: list.slice(0, opts.limit).map((d) => this.out(d)) };
  }
  async weeks() {
    return this.all("week")
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((d) => ({ start: String(d.data.start), end: String(d.data.end), saved_at: String(d.data.saved_at) }));
  }
  async latestWeek() {
    const w = this.all("week").sort((a, b) => b.id.localeCompare(a.id))[0];
    return w ? this.out(w) : null;
  }
  async weighIns(limit: number) {
    return this.all("weigh_in")
      .sort((a, b) => b.id.localeCompare(a.id))
      .slice(0, limit)
      .map((d) => this.out(d));
  }
  async put(doc: Doc) {
    if (!this.access) throw new StoreError("No access");
    if (!/^[a-z][a-z0-9-]{0,63}$/.test(doc.id)) throw new StoreError(`Bad document id ${doc.id}`);
    const prev = this.docs.get(doc.id);
    this.docs.set(doc.id, { ...structuredClone(doc), updated_at: new Date().toISOString(), seq: prev?.seq ?? ++this.seq });
  }
  async remove(ids: string[]) {
    let n = 0;
    for (const id of ids) if (this.docs.delete(id)) n++;
    return n;
  }
  async forget(kinds: Kind[] | null) {
    let n = 0;
    for (const d of this.all()) {
      if (!kinds || kinds.includes(d.kind)) {
        this.docs.delete(d.id);
        n++;
      }
    }
    if (!kinds) this.members = [];
    return n;
  }
}
