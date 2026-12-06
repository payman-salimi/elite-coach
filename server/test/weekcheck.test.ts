import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkWeek } from "../src/weekcheck.js";

const coach = join(__dirname, "..", "..", "plugins", "coach-elite", "skills", "coach");
const example = JSON.parse(readFileSync(join(coach, "assets", "week-example.json"), "utf8"));

type Week = Record<string, any>;
const clone = (): Week => structuredClone(example);

/** Week variants with known problems, to compare the two checkers on. */
const cases: [string, (w: Week) => unknown][] = [
  ["example as is", (w) => w],
  ["not an object", () => [1, 2]],
  ["no user name", (w) => ((w.user.name = ""), w)],
  ["end not start+6", (w) => ((w.week.end = "2026-12-14"), w)],
  ["bad start", (w) => ((w.week.start = "2026-13-40"), w)],
  ["checkin outside", (w) => ((w.week.checkin = "2027-01-30"), w)],
  ["no training or meals", (w) => (delete w.training, delete w.meals, w)],
  ["wrong weekday", (w) => ((w.training.days[0].day = w.training.days[0].day === "Mon" ? "Tue" : "Mon"), w)],
  ["duplicate day", (w) => (w.training.days.push(structuredClone(w.training.days[0])), w)],
  ["exercise missing reps", (w) => (delete w.training.days[0].exercises[0].reps, w)],
  ["bad training_days", (w) => ((w.training.training_days = ["Mon", "Funday"]), w)],
  ["macro text", (w) => ((w.meals.days[0].meals[0].kcal = "lots"), w)],
  ["totals off", (w) => ((w.meals.days[0].totals.kcal += 500), w)],
  ["target missing", (w) => (delete w.meals.targets.rest_day, w)],
  ["bad type", (w) => ((w.meals.days[0].type = "cheat"), w)],
  ["own targets text", (w) => ((w.meals.days[0].targets = { kcal: "x" }), w)],
  ["prep minutes text", (w) => (w.meals.prep?.length ? (w.meals.prep[0].minutes = "ten") : null, w)],
  ["grocery section no items", (w) => (w.grocery?.sections?.length ? delete w.grocery.sections[0].items : null, w)],
  ["weight entry bad", (w) => ((w.progress = { weight: [{ date: "nope", value: 70 }] }), w)],
  ["training day food mismatch", (w) => {
    const rest = w.meals.days.find((d: Week) => d.type === "rest");
    if (rest) rest.type = "training";
    return w;
  }],
  ["days not a list", (w) => ((w.training.days = { a: 1 }), w)],
  ["null target", (w) => ((w.meals.targets.training_day.kcal = null), w)],
  ["null total", (w) => ((w.meals.days[0].totals.kcal = null), w)],
  ["total as object", (w) => ((w.meals.days[0].totals.kcal = { a: 1 }), w)],
  ["training_days with booleans and lists", (w) => ((w.training.training_days = [true, null, ["Mon"], { x: "y" }]), w)],
  ["compact date", (w) => ((w.week.start = "20261207"), w)],
  ["date as a number", (w) => ((w.training.days[0].date = 20261207), w)],
  ["ISO week date", (w) => ((w.week.checkin = "2026-W50-1"), w)],
];

function pythonCheck(weeks: unknown[]): string[][] {
  const code = [
    "import json, sys",
    `sys.path.insert(0, ${JSON.stringify(join(coach, "scripts"))})`,
    "import build_week_page as b",
    "print(json.dumps([b.check(w) for w in json.load(sys.stdin)]))",
  ].join("\n");
  const out = execFileSync("python3", ["-c", code], { input: JSON.stringify(weeks) });
  return JSON.parse(out.toString());
}

describe("checkWeek", () => {
  it("accepts the example week", () => {
    expect(checkWeek(clone())).toEqual([]);
  });

  it("matches build_week_page.py on every case", () => {
    const weeks = cases.map(([, f]) => f(clone()));
    const py = pythonCheck(weeks);
    cases.forEach(([name], i) => {
      expect({ name, problems: checkWeek(weeks[i]) }).toEqual({ name, problems: py[i] });
    });
    // Most cases must actually find something, or the comparison proves little.
    expect(py.filter((p) => p.length).length).toBeGreaterThanOrEqual(cases.length - 4);
  });
});
