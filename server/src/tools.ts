// The Elite Coach tools. Each has a title and says whether it only reads, changes data, or
// deletes it, as Claude's connector directory asks.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { guideIndex, guidePage, type Guides } from "./guides.js";
import { INSTRUCTIONS } from "./instructions.js";
import { StoreError, type Doc, type Kind, type Store } from "./store.js";
import { checkWeek } from "./weekcheck.js";

export const SERVER_NAME = "elite-coach";
export const SERVER_VERSION = "0.2.0";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isoDate = z
  .string()
  .regex(ISO_DATE, "Use a date like 2026-12-07")
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), {
    message: "Not a real date",
  });
const localDate = isoDate.describe("The person's local date, YYYY-MM-DD (not UTC)");
const HISTORY_TYPES = ["week_plan", "workout_plan", "meal_plan", "checkin", "form_review", "intake", "note"] as const;
const MAX_WEEK_BYTES = 250_000;
const MAX_SECTION_BYTES = 64_000;

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const APPEND = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
// Writes that can overwrite or remove what is already saved (a field set to null, a week saved
// again, a second weigh-in on a day, a tick set back to false, an empty Up next list) are marked
// destructive, so clients can ask before running them. Only add_decision and add_history,
// which only add, are not.
const REPLACE = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };
const UNEXPECTED =
  "Elite Coach hit a problem on its side and couldn't finish that. Trying again may not help; if it keeps happening, the person can write to support@chezwoody.com.";
const DELETE = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

export interface ToolContext {
  store: Store;
  guides: Guides;
}

function ok(value: unknown): CallToolResult {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return { content: [{ type: "text", text }] };
}

function problem(text: string): CallToolResult {
  return { content: [{ type: "text", text }], isError: true };
}

const NO_ACCESS =
  "This account isn't on the Elite Coach invite list yet. Ask the coach's owner to invite the email you signed in with, then try again. If you were invited, check that Elite Coach notes is ticked for this app in Chezwoody, under Settings, Connected apps.";

function byteSize(v: unknown): number {
  return Buffer.byteLength(JSON.stringify(v), "utf8");
}

function slug(s: string, max = 24): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, max)
      .replace(/-+$/, "") || "entry"
  );
}

export function buildServer(ctx: ToolContext): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION }, { instructions: INSTRUCTIONS });
  let access: Promise<boolean> | null = null;

  /** Runs a memory tool: checks access once per request and turns store errors into plain text. */
  const memory =
    <A,>(fn: (args: A) => Promise<CallToolResult>) =>
    async (args: A): Promise<CallToolResult> => {
      try {
        access ??= ctx.store.hasAccess();
        if (!(await access)) return problem(NO_ACCESS);
        return await fn(args);
      } catch (e) {
        if (e instanceof StoreError) return problem(e.message);
        console.error("tool failed", e instanceof Error ? (e.stack ?? e.message) : e);
        return problem(UNEXPECTED);
      }
    };

  /** Like memory, without the access check: forgetting works even after access is taken away. */
  const always =
    <A,>(fn: (args: A) => Promise<CallToolResult>) =>
    async (args: A): Promise<CallToolResult> => {
      try {
        return await fn(args);
      } catch (e) {
        if (e instanceof StoreError) return problem(e.message);
        console.error("tool failed", e instanceof Error ? (e.stack ?? e.message) : e);
        return problem(UNEXPECTED);
      }
    };

  // ---- The method ----------------------------------------------------------------------

  server.registerTool(
    "get_guide",
    {
      title: "Read the coach's method",
      description:
        "Returns one part of Elite Coach's method: the front door (\"coach\"), a specialty skill such as \"hypertrophy\" or \"post-knee-surgery\", a reference such as \"coach/memory\", or a role brief such as \"agents/coach-workout-planner\". With no topic it lists every topic. Long guides come in pages: pass next_offset back as offset.",
      inputSchema: {
        topic: z.string().max(80).optional().describe("Topic id from the list, e.g. \"coach\" or \"coach/week-data\""),
        offset: z.number().int().min(0).optional().describe("Where to continue a long guide (next_offset)"),
      },
      annotations: { title: "Read the coach's method", ...READ },
    },
    always(async ({ topic, offset }: { topic?: string; offset?: number }) => {
      if (!topic) return ok(guideIndex(ctx.guides));
      const g = ctx.guides.get(topic.trim().replace(/\.md$/, ""));
      if (!g) {
        const close = [...ctx.guides.keys()].filter((k) => k.includes(topic.trim().toLowerCase())).slice(0, 8);
        return problem(
          `No guide called "${topic}".` + (close.length ? ` Did you mean: ${close.join(", ")}?` : " Call get_guide with no topic to list them."),
        );
      }
      const page = guidePage(g, offset ?? 0);
      const head = `# Guide: ${g.topic}\n` + (page.nextOffset !== null ? `(continues: call again with offset ${page.nextOffset})\n` : "");
      return ok(`${head}\n${page.text}`);
    }),
  );

  // ---- Reading memory --------------------------------------------------------------------

  server.registerTool(
    "get_memory",
    {
      title: "Read what the coach remembers",
      description:
        "Returns everything the coach remembers about the signed-in person: profile, preferences, standing decisions, recent history, the latest planned week (dates only; get_week has the plan), recent weigh-ins and the current Up next list.",
      inputSchema: {
        history_limit: z.number().int().min(1).max(200).optional().describe("How many recent history entries to include (default 20)"),
      },
      annotations: { title: "Read what the coach remembers", ...READ },
    },
    memory(async ({ history_limit }: { history_limit?: number }) => {
      const [singles, history, weeks, weighIns] = await Promise.all([
        ctx.store.getMany(["profile", "preferences", "decisions", "next"]),
        ctx.store.history({ limit: history_limit ?? 20 }),
        ctx.store.weeks(),
        ctx.store.weighIns(12),
      ]);
      const one = (id: string) => singles.find((d) => d.id === id)?.data ?? null;
      const profile = one("profile");
      const latest = weeks.at(-1);
      return ok({
        new_person: !profile,
        profile,
        preferences: one("preferences"),
        decisions: (one("decisions")?.items as unknown[]) ?? [],
        history: history.entries.reverse().map((d) => ({ id: d.id, ...d.data })),
        history_total: history.total,
        latest_week: latest ?? null,
        weeks_saved: weeks.map((w) => w.start),
        weigh_ins: weighIns.reverse().map((d) => d.data),
        up_next: one("next"),
      });
    }),
  );

  server.registerTool(
    "get_week",
    {
      title: "Read a planned week",
      description:
        "Returns one planned week (workouts, meals, prep, grocery list) and what has been ticked off so far, with the weight and reps (results) of sets logged in the Chezwoody portal. With no start date it returns the latest week.",
      inputSchema: { start: isoDate.optional().describe("The week's first day, YYYY-MM-DD") },
      annotations: { title: "Read a planned week", ...READ },
    },
    memory(async ({ start }: { start?: string }) => {
      const week: Doc | null = start ? await ctx.store.get(`week-${start}`) : await ctx.store.latestWeek();
      if (!week) return ok(start ? `No week saved for ${start}.` : "No weeks saved yet.");
      const log = await ctx.store.get(`log-${week.data.start}`);
      return ok({ week: week.data, log: log?.data ?? null });
    }),
  );

  server.registerTool(
    "list_history",
    {
      title: "List coaching history",
      description: "Lists history entries (plans, check-ins, form reviews, intake, notes), newest last.",
      inputSchema: {
        type: z.enum(HISTORY_TYPES).optional().describe("Only this type"),
        limit: z.number().int().min(1).max(500).optional().describe("How many, from the newest (default 50)"),
      },
      annotations: { title: "List coaching history", ...READ },
    },
    memory(async ({ type, limit }: { type?: (typeof HISTORY_TYPES)[number]; limit?: number }) => {
      const h = await ctx.store.history({ limit: limit ?? 50, type });
      return ok({ total: h.total, entries: h.entries.reverse().map((d) => ({ id: d.id, ...d.data })) });
    }),
  );

  // ---- Saving memory ---------------------------------------------------------------------

  const section = (id: "profile" | "preferences", label: string, extra: string) =>
    server.registerTool(
      `save_${id}`,
      {
        title: `Save the ${label}`,
        description:
          `Saves the person's ${label}, in the shape "coach/memory" gives. ${extra} mode "merge" (default) changes only the fields you send; a field sent as null is removed. mode "replace" swaps the whole ${label} for what you send.`,
        inputSchema: {
          [id]: z.record(z.string(), z.unknown()).describe(`The ${label} fields`),
          mode: z.enum(["merge", "replace"]).optional(),
        },
        annotations: { title: `Save the ${label}`, ...REPLACE },
      },
      memory(async (args: Record<string, unknown>) => {
        const incoming = args[id] as Record<string, unknown>;
        const current = args.mode === "replace" ? {} : ((await ctx.store.get(id))?.data ?? {});
        const next: Record<string, unknown> = { ...current };
        for (const [k, v] of Object.entries(incoming)) {
          if (v === null) delete next[k];
          else next[k] = v;
        }
        if (byteSize(next) > MAX_SECTION_BYTES) return problem(`The ${label} is too large to save. Keep it to the fields "coach/memory" lists.`);
        await ctx.store.put({ id, kind: id, data: next });
        if (id === "profile" && typeof next.name === "string") await ctx.store.touchMember(next.name);
        return ok({ saved: id, [id]: next });
      }),
    );
  section(
    "profile",
    "profile",
    "Use it for the intake answers and any later change (weight, injuries, goal, macros), and set updated_on to the person's local date.",
  );
  section("preferences", "preferences", "Use it for units, remember, export format, training_days and the like.");

  server.registerTool(
    "add_decision",
    {
      title: "Add a standing decision",
      description:
        "Adds a standing choice every future plan must respect, with the reason (for example: no barbell back squat, because of the left knee).",
      inputSchema: {
        decision: z.string().min(3).max(500),
        reason: z.string().min(2).max(500),
        date: localDate,
      },
      annotations: { title: "Add a standing decision", ...APPEND },
    },
    memory(async ({ decision, reason, date }: { decision: string; reason: string; date: string }) => {
      const items = (((await ctx.store.get("decisions"))?.data.items as unknown[]) ?? []).slice();
      items.push({ date, decision, reason });
      await ctx.store.put({ id: "decisions", kind: "decisions", data: { items } });
      return ok({ saved: "decision", decisions: items });
    }),
  );

  server.registerTool(
    "remove_decision",
    {
      title: "Remove a standing decision",
      description: "Removes a standing decision the person no longer wants, matched by its exact text.",
      inputSchema: { decision: z.string().min(1).max(500).describe("The decision's text, exactly as get_memory shows it") },
      annotations: { title: "Remove a standing decision", ...DELETE },
    },
    memory(async ({ decision }: { decision: string }) => {
      const items = ((await ctx.store.get("decisions"))?.data.items as { decision?: string }[]) ?? [];
      const kept = items.filter((x) => x?.decision !== decision);
      if (kept.length === items.length) return problem(`No decision reads exactly "${decision}". Check get_memory for the text.`);
      await ctx.store.put({ id: "decisions", kind: "decisions", data: { items: kept } });
      return ok({ removed: decision, decisions: kept });
    }),
  );

  server.registerTool(
    "add_history",
    {
      title: "Add a history entry",
      description:
        "Records one event: a plan made, a check-in, a form review, the intake, or a one-line note about the conversation.",
      inputSchema: {
        type: z.enum(HISTORY_TYPES),
        summary: z.string().min(3).max(2000),
        date: localDate,
        week_start: isoDate.optional().describe("The week it is about, if any"),
      },
      annotations: { title: "Add a history entry", ...APPEND },
    },
    memory(async (a: { type: string; summary: string; date: string; week_start?: string }) => {
      const date = a.date;
      const base = `h-${date}-${slug(a.type)}`;
      let id = base;
      for (let n = 2; await ctx.store.get(id); n++) id = `${base}-${n}`;
      const data: Record<string, unknown> = { date, type: a.type, summary: a.summary };
      if (a.week_start) data.week_start = a.week_start;
      await ctx.store.put({ id, kind: "history", data });
      return ok({ saved: id, entry: data });
    }),
  );

  server.registerTool(
    "save_week",
    {
      title: "Save a planned week",
      description:
        "Checks and saves one planned week: workouts, meals, prep and grocery list, in the shape \"coach/week-data\" gives. If the data has problems nothing is saved and every problem is listed: fix them all and call again. Saving the same start date again replaces that week.",
      inputSchema: { week: z.record(z.string(), z.unknown()).describe("The week data object") },
      annotations: { title: "Save a planned week", ...REPLACE },
    },
    memory(async ({ week }: { week: Record<string, unknown> }) => {
      const problems = checkWeek(week);
      if (problems.length) return problem(`The week wasn't saved. Fix these and call save_week again:\n- ${problems.join("\n- ")}`);
      const w = week.week as { start: string; end: string };
      if (!ISO_DATE.test(w.start)) return problem("week.start must be a date like 2026-12-07");
      const doc = { start: w.start, end: w.end, saved_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"), data: week };
      if (byteSize(doc) > MAX_WEEK_BYTES) return problem("The week is too large to save (250 KB). Shorten recipes or notes.");
      await ctx.store.put({ id: `week-${w.start}`, kind: "week", data: doc });
      return ok({ saved: `week-${w.start}`, start: w.start, end: w.end });
    }),
  );

  server.registerTool(
    "log_weigh_in",
    {
      title: "Log a weigh-in",
      description: "Records the person's body weight for a day. A second weigh-in on the same day replaces the first.",
      inputSchema: {
        value: z.number().positive().max(700),
        unit: z.enum(["kg", "lb"]),
        date: localDate,
      },
      annotations: { title: "Log a weigh-in", ...REPLACE },
    },
    memory(async ({ value, unit, date }: { value: number; unit: "kg" | "lb"; date: string }) => {
      const d = date;
      const data = { date: d, value, unit, source: "claude" };
      await ctx.store.put({ id: `weigh-${d}`, kind: "weigh_in", data });
      return ok({ saved: `weigh-${d}`, weigh_in: data });
    }),
  );

  server.registerTool(
    "log_sets",
    {
      title: "Tick off sets or groceries",
      description:
        "Marks sets done (or not) for a week, keyed \"<Day>-<exercise index>-<set index>\" counting from 0 (\"Mon-0-2\" is the third set of Monday's first exercise), and grocery items bought, keyed \"<section>|<line>\" with the line as the week page shows it (\"<item>, <qty>\" when there is a quantity). Only the keys you send change.",
      inputSchema: {
        week_start: isoDate,
        sets: z.record(z.string().regex(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)-\d{1,2}-\d{1,2}$/), z.boolean()).optional(),
        grocery: z.record(z.string().min(3).max(200), z.boolean()).optional(),
      },
      annotations: { title: "Tick off sets or groceries", ...REPLACE },
    },
    memory(async (a: { week_start: string; sets?: Record<string, boolean>; grocery?: Record<string, boolean> }) => {
      if (!a.sets && !a.grocery) return problem("Send sets, grocery, or both.");
      const id = `log-${a.week_start}`;
      const cur = (await ctx.store.get(id))?.data ?? {};
      const data = {
        ...cur,
        sets: { ...((cur.sets as object) ?? {}), ...(a.sets ?? {}) },
        grocery: { ...((cur.grocery as object) ?? {}), ...(a.grocery ?? {}) },
      };
      if (byteSize(data) > MAX_SECTION_BYTES) return problem("Too many ticks for one week.");
      await ctx.store.put({ id, kind: "log", data });
      return ok({ saved: id, log: data });
    }),
  );

  server.registerTool(
    "set_next",
    {
      title: "Set the Up next list",
      description: "Replaces the person's Up next list: the coach's top actions, each with why and when. Send an empty list to clear it.",
      inputSchema: {
        week_start: isoDate.optional(),
        items: z
          .array(z.object({ action: z.string().min(2).max(300), why: z.string().max(300).optional(), when: z.string().max(100).optional() }))
          .max(5),
      },
      annotations: { title: "Set the Up next list", ...REPLACE },
    },
    memory(async ({ week_start, items }: { week_start?: string; items: { action: string; why?: string; when?: string }[] }) => {
      if (!items.length) {
        await ctx.store.remove(["next"]);
        return ok({ cleared: "next" });
      }
      const data: Record<string, unknown> = { made_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"), items };
      if (week_start) data.week_start = week_start;
      await ctx.store.put({ id: "next", kind: "next", data });
      return ok({ saved: "next", up_next: data });
    }),
  );

  // ---- Forgetting ------------------------------------------------------------------------

  const SCOPES: Record<string, Kind[] | null> = {
    everything: null,
    profile: ["profile"],
    preferences: ["preferences"],
    decisions: ["decisions"],
    history: ["history"],
    weeks: ["week", "log"],
    weigh_ins: ["weigh_in"],
    up_next: ["next"],
  };

  server.registerTool(
    "forget",
    {
      title: "Forget saved data",
      description:
        "Permanently deletes what the coach remembers: everything (including the person's name on the coach's members list), or one part (profile, preferences, decisions, history, weeks, weigh_ins, up_next). One detail, such as injury notes, is removed by saving the profile with that field set to null. Runs only with confirm: true, meaning the person said yes to deleting.",
      inputSchema: {
        scope: z.enum(Object.keys(SCOPES) as [string, ...string[]]),
        confirm: z.literal(true).describe("Must be true: the person said yes to deleting"),
      },
      annotations: { title: "Forget saved data", ...DELETE },
    },
    always(async ({ scope }: { scope: string; confirm: true }) => {
      const n = await ctx.store.forget(SCOPES[scope]);
      return ok({ forgot: scope, documents_deleted: n });
    }),
  );

  return server;
}
