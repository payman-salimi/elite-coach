import { describe, expect, it } from "vitest";
import { guideIndex, guidePage, loadGuides, rewritePaths, topicFor, PAGE_CHARS } from "../src/guides.js";
import { INSTRUCTIONS } from "../src/instructions.js";

const guides = loadGuides();

describe("guides", () => {
  it("maps plugin files to topics", () => {
    expect(topicFor("skills/hypertrophy/SKILL.md")).toBe("hypertrophy");
    expect(topicFor("skills/coach/references/memory.md")).toBe("coach/memory");
    expect(topicFor("references/plain-english.md")).toBe("references/plain-english");
    expect(topicFor("agents/coach-intake.md")).toBe("agents/coach-intake");
    expect(topicFor("skills/coach/scripts/build_week_page.py")).toBeNull();
    expect(topicFor("skills/coach/evals/evals.json")).toBeNull();
  });

  it("rewrites plugin paths into guide topics", () => {
    const known = new Set(guides.keys());
    expect(rewritePaths("read `${CLAUDE_PLUGIN_ROOT}/skills/fat-loss/SKILL.md` now", { known })).toBe('read `guide "fat-loss"` now');
    expect(rewritePaths("see references/memory.md.", { ownSkill: "coach", known })).toBe('see guide "coach/memory".');
    expect(rewritePaths("| `S/powerlifting/SKILL.md` |", { isAgent: true, known })).toBe('| `guide "powerlifting"` |');
    expect(rewritePaths("in `../../references/training-standards.md`", { ownSkill: "elite-athlete", known })).toBe(
      'in `guide "references/training-standards"`',
    );
    expect(rewritePaths("is `skills/coach/references/widgets.md`.", { known })).toBe('is `guide "coach/widgets"`.');
    expect(rewritePaths("its `references/intake-detail.md`", { isAgent: true, known })).toBe('its `guide "nutrition-intake/intake-detail"`');
    expect(rewritePaths("(memory.md, section 2)", { known })).toBe('(guide "coach/memory", section 2)');
    expect(rewritePaths("Read SKILL.md first", { known })).toBe("Read SKILL.md first");
  });

  it("loads every skill, the coach references and the agent briefs", () => {
    for (const t of ["coach", "coach/memory", "coach/week-data", "coach/week-example", "coach/first-run",
      "coach/safety-flags", "hypertrophy", "powerlifting", "references/plain-english",
      "agents/coach-workout-planner", "agents/coach-safety-review", "agents/coach-quality-review"]) {
      expect(guides.has(t), t).toBe(true);
    }
    expect(guides.size).toBeGreaterThan(50);
  });

  it("leaves no plugin path to a guide unrewritten, and every guide link resolves", () => {
    const broken: string[] = [];
    for (const g of guides.values()) {
      for (const m of g.text.matchAll(/[\w./${}-]*[\w-]+\.md\b/g)) if (m[0] !== "SKILL.md") broken.push(`${g.topic}: ${m[0]}`);
      for (const m of g.text.matchAll(/guide "([^"]+)"/g)) if (!guides.has(m[1])) broken.push(`${g.topic}: ${m[0]}`);
    }
    expect(broken).toEqual([]);
  });

  it("names only real topics in the server instructions", () => {
    const named = [...INSTRUCTIONS.matchAll(/"([a-z][\w/-]+)"/g)].map((m) => m[1]).filter((t) => t.includes("/") || guides.has(t));
    for (const t of named) expect(guides.has(t), t).toBe(true);
  });

  it("indexes topics and pages long guides without losing text", () => {
    expect(guideIndex(guides)).toContain("- hypertrophy:");
    const g = { topic: "x", title: "x", summary: "", text: ("line of text\n").repeat(10_000) };
    let off = 0;
    let all = "";
    for (;;) {
      const p = guidePage(g, off);
      expect(p.text.length).toBeLessThanOrEqual(PAGE_CHARS);
      all += p.text;
      if (p.nextOffset === null) break;
      off = p.nextOffset;
    }
    expect(all).toBe(g.text);
  });
});
