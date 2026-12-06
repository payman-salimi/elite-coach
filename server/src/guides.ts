// The coach's method, read from the coach-elite plugin: every skill, skill reference, shared
// reference and agent brief becomes a "guide topic" the get_guide tool can return.
//
// Topic ids:
//   <skill>                 skills/<skill>/SKILL.md            e.g. hypertrophy
//   <skill>/<file>          skills/<skill>/references/<file>   e.g. coach/memory
//   references/<file>       references/<file>                  e.g. references/training-standards
//   agents/<name>           agents/<name>.md                   e.g. agents/coach-workout-planner
//   coach/week-example      skills/coach/assets/week-example.json
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, sep, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export interface Guide {
  topic: string;
  title: string;
  summary: string;
  text: string;
}

export type Guides = Map<string, Guide>;

const SKIP_DIRS = new Set(["evals", "scripts", "tools", "__pycache__"]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(p, out);
    } else {
      out.push(p);
    }
  }
  return out;
}

/** Topic id for a plugin file, or null when the file isn't served. */
export function topicFor(pluginRelPath: string): string | null {
  const parts = pluginRelPath.split(/[\\/]/);
  if (pluginRelPath === "skills/coach/assets/week-example.json") return "coach/week-example";
  if (!pluginRelPath.endsWith(".md")) return null;
  const stem = (s: string) => s.replace(/\.md$/, "");
  if (parts[0] === "skills" && parts.length === 3 && parts[2] === "SKILL.md") return parts[1];
  if (parts[0] === "skills" && parts.length >= 4 && parts[2] === "references") {
    return `${parts[1]}/${stem(parts.slice(3).join("/"))}`;
  }
  if (parts[0] === "references" && parts.length === 2) return `references/${stem(parts[1])}`;
  if (parts[0] === "agents" && parts.length === 2) return `agents/${stem(parts[1])}`;
  return null;
}

function splitFrontMatter(text: string): { meta: Record<string, string>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = /^([a-zA-Z_-]+):\s*(.*)$/.exec(line);
    if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1").replace(/\\"/g, '"');
  }
  return { meta, body: text.slice(m[0].length) };
}

function firstSentence(s: string, max = 200): string {
  const flat = s.replace(/\s+/g, " ").trim();
  const end = flat.search(/[.!?](\s|$)/);
  const one = end > 0 ? flat.slice(0, end + 1) : flat;
  return one.length > max ? one.slice(0, max - 1).trimEnd() + "…" : one;
}

/**
 * Plugin paths inside the text become topic ids, so a guide can point to another guide:
 * `${CLAUDE_PLUGIN_ROOT}/skills/hypertrophy/SKILL.md` -> `guide "hypertrophy"`, and, inside a
 * skill, `references/memory.md` -> `guide "coach/memory"`; in an agent brief,
 * `S/hypertrophy/SKILL.md` -> `guide "hypertrophy"`.
 */
export function rewritePaths(
  text: string,
  ownSkill: string | null,
  isAgent = false,
  exists: (topic: string) => boolean = () => true,
): string {
  let out = text;
  if (isAgent) {
    // Agent briefs say "`S` is `${CLAUDE_PLUGIN_ROOT}/skills`" and then use S/<skill>/....
    out = out.replace(/(^|[\s(`'"|])S\/([\w./-]+\.md)\b/g, (whole, pre: string, rel: string) => {
      const t = topicFor(`skills/${rel}`);
      return t ? `${pre}guide "${t}"` : whole;
    });
  }
  out = out.replace(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+\.(?:md|json))/g, (whole, rel: string) => {
    const t = topicFor(rel);
    return t ? `guide "${t}"` : whole;
  });
  if (ownSkill) {
    // A skill's own references/ folder first, then the plugin's shared references/.
    out = out.replace(/(^|[\s(`'"])references\/([\w./-]+)\.md\b/g, (whole, pre: string, file: string) => {
      const own = `${ownSkill}/${file}`;
      const shared = `references/${file}`;
      if (exists(own)) return `${pre}guide "${own}"`;
      if (exists(shared)) return `${pre}guide "${shared}"`;
      return whole;
    });
  }
  return out;
}

export function loadGuidesFromPlugin(pluginRoot: string): Guides {
  const guides: Guides = new Map();
  const files = walk(pluginRoot)
    .map((file) => ({ file, rel: relative(pluginRoot, file).split(sep).join("/") }))
    .map((f) => ({ ...f, topic: topicFor(f.rel) }))
    .filter((f): f is { file: string; rel: string; topic: string } => f.topic !== null);
  const known = new Set(files.map((f) => f.topic));
  for (const { file, rel, topic } of files) {
    const raw = readFileSync(file, "utf8");
    const parts = rel.split("/");
    const ownSkill = parts[0] === "skills" ? parts[1] : null;
    let title = topic;
    let summary = "";
    let body = raw;
    if (rel.endsWith(".md")) {
      const fm = splitFrontMatter(raw);
      body = fm.body;
      const h1 = /^#\s+(.+)$/m.exec(body);
      title = h1 ? h1[1].trim() : fm.meta.name || topic;
      if (fm.meta.description) {
        summary = firstSentence(fm.meta.description);
      } else {
        const para = body
          .replace(/^#.*$/gm, "")
          .split(/\n\s*\n/)
          .map((x) => x.trim())
          .find((x) => x && !x.startsWith("|") && !x.startsWith("```") && !x.startsWith("-"));
        summary = para ? firstSentence(para) : "";
      }
    } else {
      title = "Example week data";
      summary = "A complete, valid week in the shape save_week takes.";
    }
    guides.set(topic, { topic, title, summary, text: rewritePaths(body, ownSkill, parts[0] === "agents", (t) => known.has(t)) });
  }
  return guides;
}

export function guidesToJson(guides: Guides): string {
  return JSON.stringify([...guides.values()]);
}

export function guidesFromJson(json: string): Guides {
  const list = JSON.parse(json) as Guide[];
  return new Map(list.map((g) => [g.topic, g]));
}

/**
 * The bundled guides.json next to the built server, or, in development and tests, the
 * plugin folder in this repo.
 */
export function loadGuides(): Guides {
  const here = dirname(fileURLToPath(import.meta.url));
  const bundled = [join(here, "guides.json"), join(here, "..", "guides.json")].find(existsSync);
  if (bundled) return guidesFromJson(readFileSync(bundled, "utf8"));
  const plugin = join(here, "..", "..", "plugins", "coach-elite");
  if (!existsSync(plugin)) throw new Error(`No guides.json and no plugin folder at ${plugin}`);
  return loadGuidesFromPlugin(plugin);
}

export const PAGE_CHARS = 40_000;

/** The topic list, grouped, for get_guide with no topic. */
export function guideIndex(guides: Guides): string {
  const groups: Record<string, Guide[]> = { Skills: [], "Skill references": [], "Shared references": [], "Role briefs": [] };
  for (const g of guides.values()) {
    if (g.topic.startsWith("agents/")) groups["Role briefs"].push(g);
    else if (g.topic.startsWith("references/")) groups["Shared references"].push(g);
    else if (g.topic.includes("/")) groups["Skill references"].push(g);
    else groups.Skills.push(g);
  }
  const lines = ["Guide topics. Call get_guide with a topic id to read one.", ""];
  for (const [name, list] of Object.entries(groups)) {
    if (!list.length) continue;
    lines.push(`## ${name}`);
    for (const g of list.sort((a, b) => a.topic.localeCompare(b.topic))) {
      lines.push(`- ${g.topic}: ${g.summary || g.title}`);
    }
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

/** One page of a guide. Long guides come in pages of PAGE_CHARS, cut at a line break. */
export function guidePage(g: Guide, offset = 0): { text: string; nextOffset: number | null } {
  const total = g.text.length;
  if (offset >= total) return { text: "", nextOffset: null };
  let end = Math.min(total, offset + PAGE_CHARS);
  if (end < total) {
    const nl = g.text.lastIndexOf("\n", end - 1);
    if (nl > offset) end = nl + 1;
  }
  return { text: g.text.slice(offset, end), nextOffset: end < total ? end : null };
}

