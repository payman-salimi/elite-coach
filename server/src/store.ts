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

/** One person's documents. Every method acts as that person; the database enforces it. */
export interface Store {
  hasAccess(): Promise<boolean>;
  touchMember(name: string | null): Promise<void>;
  list(kinds?: Kind[]): Promise<Doc[]>;
  get(id: string): Promise<Doc | null>;
  put(doc: Doc): Promise<void>;
  /** Deletes the given ids, or every document of the given kinds. Returns how many went. */
  remove(sel: { ids?: string[]; kinds?: Kind[] }): Promise<number>;
}

export class StoreError extends Error {}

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

  async list(kinds?: Kind[]): Promise<Doc[]> {
    let q = this.db.from("documents").select("id, kind, data, updated_at");
    if (kinds?.length) q = q.in("kind", kinds);
    const { data, error } = await q.order("id").limit(2000);
    if (error) this.fail("read your coach memory", error);
    return (data ?? []) as Doc[];
  }

  async get(id: string): Promise<Doc | null> {
    const { data, error } = await this.db
      .from("documents")
      .select("id, kind, data, updated_at")
      .eq("id", id)
      .maybeSingle();
    if (error) this.fail("read your coach memory", error);
    return (data as Doc | null) ?? null;
  }

  async put(doc: Doc): Promise<void> {
    const { error } = await this.db
      .from("documents")
      .upsert({ id: doc.id, kind: doc.kind, data: doc.data }, { onConflict: "user_id,id" });
    if (error) this.fail("save to your coach memory", error);
  }

  async remove(sel: { ids?: string[]; kinds?: Kind[] }): Promise<number> {
    if (!sel.ids?.length && !sel.kinds?.length) return 0;
    let q = this.db.from("documents").delete({ count: "exact" });
    if (sel.ids?.length) q = q.in("id", sel.ids);
    if (sel.kinds?.length) q = q.in("kind", sel.kinds);
    const { count, error } = await q;
    if (error) this.fail("delete from your coach memory", error);
    return count ?? 0;
  }
}

/** An in-memory Store for tests and local trials. */
export class MemoryStore implements Store {
  docs = new Map<string, Doc>();
  members: { name: string | null; at: Date }[] = [];
  constructor(public access = true) {}

  async hasAccess() {
    return this.access;
  }
  async touchMember(name: string | null) {
    if (!this.access) throw new StoreError("No access");
    this.members.push({ name, at: new Date() });
  }
  async list(kinds?: Kind[]) {
    return [...this.docs.values()]
      .filter((d) => !kinds?.length || kinds.includes(d.kind))
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((d) => structuredClone(d));
  }
  async get(id: string) {
    const d = this.docs.get(id);
    return d ? structuredClone(d) : null;
  }
  async put(doc: Doc) {
    if (!/^[a-z][a-z0-9-]{0,63}$/.test(doc.id)) throw new StoreError(`Bad document id ${doc.id}`);
    this.docs.set(doc.id, { ...structuredClone(doc), updated_at: new Date().toISOString() });
  }
  async remove(sel: { ids?: string[]; kinds?: Kind[] }) {
    if (!sel.ids?.length && !sel.kinds?.length) return 0;
    let n = 0;
    for (const d of [...this.docs.values()]) {
      const idOk = !sel.ids?.length || sel.ids.includes(d.id);
      const kindOk = !sel.kinds?.length || sel.kinds.includes(d.kind);
      if (idOk && kindOk) {
        this.docs.delete(d.id);
        n++;
      }
    }
    return n;
  }
}
