// Checks week data, the same rules as check() in
// plugins/coach-elite/skills/coach/scripts/build_week_page.py (keep the two in step; the
// tests compare them). Returns plain problems; an empty list means the week is fine.

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MACROS = ["kcal", "protein_g", "carbs_g", "fat_g"];

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** A plain finite number, or null for text, booleans, NaN and infinity. */
function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** A calendar date written exactly as YYYY-MM-DD, as days since 1970-01-01 (UTC), or null. */
function date(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return t / 86_400_000;
}

function iso(day: number): string {
  return new Date(day * 86_400_000).toISOString().slice(0, 10);
}

/** Mon..Sun for a day number. 1970-01-01 was a Thursday. */
function weekday(day: number): string {
  return DAYS[(((day + 3) % 7) + 7) % 7];
}

/** How Python's str() writes a JSON value, so messages match build_week_page.py. */
function py(v: unknown): string {
  if (v === null || v === undefined) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  const repr = (x: unknown): string =>
    typeof x === "string" ? `'${x.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'` : py(x);
  if (Array.isArray(v)) return `[${v.map(repr).join(", ")}]`;
  return `{${Object.entries(v as Obj).map(([k, x]) => `${repr(k)}: ${repr(x)}`).join(", ")}}`;
}

const blank = (v: unknown) => v === null || v === undefined || v === "";

export function checkWeek(d: unknown): string[] {
  const p: string[] = [];
  if (!isObj(d)) return ["top level: must be an object"];

  const obj = (v: unknown, where: string): Obj => {
    if (v === null || v === undefined) return {};
    if (!isObj(v)) {
      p.push(`${where}: must be an object`);
      return {};
    }
    return v;
  };
  const arr = (v: unknown, where: string): unknown[] => {
    if (v === null || v === undefined) return [];
    if (!Array.isArray(v)) {
      p.push(`${where}: must be a list`);
      return [];
    }
    return v;
  };
  const need = (o: unknown, keys: string[], where: string) => {
    for (const k of keys) {
      if (!isObj(o) || blank(o[k])) p.push(`${where}: missing '${k}'`);
    }
  };
  const truthy = (v: unknown) =>
    !(v === null || v === undefined || v === "" || v === 0 || v === false ||
      (Array.isArray(v) && v.length === 0) || (isObj(v) && Object.keys(v).length === 0));

  need(d, ["version", "user", "week"], "top level");
  const week = obj(d.week, "week");
  need(week, ["start", "end"], "week");
  need(obj(d.user, "user"), ["name"], "user");
  if (!truthy(d.training) && !truthy(d.meals)) p.push("top level: needs 'training', 'meals', or both");

  const start = date(week.start);
  const end = date(week.end);
  if (truthy(week.start) && start === null) p.push("week: start must be a date like 2026-12-07");
  if (truthy(week.end) && end === null) p.push("week: end must be a date like 2026-12-13");
  if (start !== null && end !== null && end !== start + 6) {
    p.push(`week: end must be 6 days after start (${iso(start + 6)})`);
  }
  if (truthy(week.checkin) && start !== null) {
    const c = date(week.checkin);
    if (c === null || c < start || c > start + 6) p.push("week: checkin must be a date inside the week");
  }

  const checkDay = (day: Obj, w: string, seen: Set<string>, inWeek = true) => {
    const name = day.day;
    if (typeof name !== "string" || !DAYS.includes(name)) {
      p.push(`${w}: day must be one of ${DAYS.join(", ")}`);
    } else if (seen.has(name)) {
      p.push(`${w}: ${name} appears twice`);
    } else {
      seen.add(name);
    }
    const dt = date(day.date);
    if (truthy(day.date) && dt === null) {
      p.push(`${w}: date must be a date like 2026-12-07`);
    } else if (dt !== null && typeof name === "string" && DAYS.includes(name) && weekday(dt) !== name) {
      p.push(`${w}: ${py(day.date)} is a ${weekday(dt)}, not a ${name}`);
    } else if (dt !== null && inWeek && start !== null && !(start <= dt && dt <= start + 6)) {
      p.push(`${w}: ${py(day.date)} is outside the week`);
    }
  };

  const t = obj(d.training, "training");
  let seen = new Set<string>();
  arr(t.days, "training.days").forEach((day, i) => {
    const w = `training.days[${i}]`;
    if (!isObj(day)) {
      p.push(`${w}: must be an object`);
      return;
    }
    need(day, ["day", "date", "name"], w);
    checkDay(day, w, seen);
    arr(day.exercises, `${w}.exercises`).forEach((e, j) => need(e, ["name", "sets", "reps"], `${w}.exercises[${j}]`));
  });
  for (const x of arr(t.training_days, "training.training_days")) {
    if (typeof x !== "string" || !DAYS.includes(x)) {
      p.push(`training.training_days: '${py(x)}' must be one of ${DAYS.join(", ")}`);
    }
  }

  const m = obj(d.meals, "meals");
  if (Object.keys(m).length) {
    const targets = obj(m.targets, "meals.targets");
    need(targets, ["training_day", "rest_day"], "meals.targets");
    for (const kind of ["training_day", "rest_day"]) {
      const tg = targets[kind];
      if (isObj(tg)) {
        for (const k of MACROS) if (num(tg[k]) === null) p.push(`meals.targets.${kind}.${k} must be a number`);
      }
    }
  }
  seen = new Set<string>();
  arr(m.days, "meals.days").forEach((day, i) => {
    const w = `meals.days[${i}]`;
    if (!isObj(day)) {
      p.push(`${w}: must be an object`);
      return;
    }
    need(day, ["day", "date", "type", "meals", "totals"], w);
    checkDay(day, w, seen);
    if (day.type !== "training" && day.type !== "rest") p.push(`${w}: type must be 'training' or 'rest'`);
    if (day.targets !== null && day.targets !== undefined) {
      const own = obj(day.targets, `${w}.targets`);
      if (Object.keys(own).length) {
        for (const k of MACROS) if (num(own[k]) === null) p.push(`${w}.targets.${k} must be a number`);
      }
    }
    const tot = obj(day.totals, `${w}.totals`);
    const meals = arr(day.meals, `${w}.meals`);
    let ok = true;
    meals.forEach((x, j) => {
      need(x, ["slot", "name", ...MACROS], `${w}.meals[${j}]`);
      for (const k of MACROS) {
        if (isObj(x) && !blank(x[k]) && num(x[k]) === null) {
          p.push(`${w}.meals[${j}].${k} must be a number`);
          ok = false;
        }
      }
    });
    for (const k of MACROS) {
      if (Object.keys(tot).length && !blank(tot[k]) && num(tot[k]) === null) {
        p.push(`${w}.totals.${k} must be a number`);
        ok = false;
      }
    }
    if (meals.length && Object.keys(tot).length && ok) {
      for (const k of MACROS) {
        const s = meals.reduce<number>((acc, x) => acc + (isObj(x) ? num(x[k]) ?? 0 : 0), 0);
        if (Math.abs(s - (num(tot[k]) ?? 0)) > Math.max(2, 0.02 * s)) {
          p.push(`${w}: totals.${k} is ${py(tot[k])} but the meals add up to ${pyRound(s)}`);
        }
      }
    }
  });
  arr(m.prep, "meals.prep").forEach((prep, i) => {
    const w = `meals.prep[${i}]`;
    need(prep, ["day", "date", "minutes", "steps"], w);
    if (isObj(prep)) {
      checkDay(prep, w, new Set(), false);
      if (!blank(prep.minutes) && num(prep.minutes) === null) p.push(`${w}.minutes must be a number`);
    }
  });

  const g = obj(d.grocery, "grocery");
  arr(g.sections, "grocery.sections").forEach((s, i) => need(s, ["name", "items"], `grocery.sections[${i}]`));

  const pr = obj(d.progress, "progress");
  arr(pr.weight, "progress.weight").forEach((x, i) => {
    if (!isObj(x) || date(x.date) === null || num(x.value) === null) {
      p.push(`progress.weight[${i}]: needs a date and a number value`);
    }
  });

  if (p.length) return p;
  const tdays = (Array.isArray(t.days) ? t.days : []).filter(isObj);
  const listed = Array.isArray(t.training_days) && t.training_days.length ? (t.training_days as string[]) : null;
  const td = new Set<unknown>(listed ?? tdays.map((x) => x.day));
  if (td.size) {
    for (const day of (Array.isArray(m.days) ? m.days : []) as Obj[]) {
      if (day.type === "training" && !td.has(day.day)) {
        p.push(`meals.days: ${py(day.day)} is a training day for food but has no session`);
      }
      if (day.type === "rest" && td.has(day.day)) {
        p.push(`meals.days: ${py(day.day)} has a session but is a rest day for food`);
      }
    }
  }
  return p;
}

/** Python's round(): halves go to the even neighbour. */
function pyRound(x: number): number {
  const f = Math.floor(x);
  const diff = x - f;
  if (diff > 0.5) return f + 1;
  if (diff < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}
