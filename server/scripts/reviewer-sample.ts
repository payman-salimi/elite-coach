// Prints SQL that fills a reviewer's Elite Coach account with sample coaching, for the
// connectors directory's test account (docs/directory-submission.md, "Test account").
//
//   npx tsx scripts/reviewer-sample.ts reviewer@example.com > reviewer-sample.sql
//
// Run the output in Supabase's SQL editor after the reviewer account exists (it signed in to
// the portal once). It invites the address, adds the account to the members list as
// "Sample Reviewer", and writes a sample profile, preferences, a standing decision, history,
// weigh-ins, Up next and one planned week (the plugin's example week, checked first). Running
// it again replaces the sample. All of it is made up; nothing here is a real person's.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkWeek } from "../src/weekcheck.js";

const email = process.argv[2]?.trim().toLowerCase();
// Plain characters only: the address goes into the SQL as a literal.
if (!email || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email)) {
  console.error("Give the reviewer's email: npx tsx scripts/reviewer-sample.ts reviewer@example.com");
  process.exit(2);
}

const here = dirname(fileURLToPath(import.meta.url));
const example = readFileSync(
  join(here, "..", "..", "plugins", "coach-elite", "skills", "coach", "assets", "week-example.json"),
  "utf8",
);

// Move the example week to the week the reviewer will see: it starts on the Monday of this
// week, so "plan my week" and the check-in behave as for a current user. A whole number of
// weeks, so every weekday stays the same.
const exampleStart: string = JSON.parse(example).week.start;
const today = new Date();
const monday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
const shiftDays = Math.round((monday.getTime() - Date.parse(`${exampleStart}T00:00:00Z`)) / 86_400_000);
const shift = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + shiftDays);
  return d.toISOString().slice(0, 10);
};
const week = JSON.parse(example.replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (m) => shift(m)));
const problems = checkWeek(week);
if (problems.length) {
  console.error(`The example week doesn't pass the check:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}

const start: string = week.week.start;
const end: string = week.week.end;
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const intakeDay = addDays(start, -3);

const docs: { id: string; kind: string; data: unknown }[] = [
  {
    id: "profile",
    kind: "profile",
    data: {
      name: "Sam",
      units: "metric",
      age: 34,
      sex: "female",
      height_cm: 168,
      weight_kg: 72,
      par_q: { q1: "no", q2: "no", q3: "no", q4: "no", q5: "no", q6: "no", q7: "no" },
      conditions: [],
      medications: [],
      injuries: [{ area: "knee", side: "left", detail: "old sprain", status: "cleared" }],
      pregnancy: "none",
      training_history: "2 years, 3x/week, gym",
      working_weights: { squat: "60 kg x 5", bench: "40 kg x 5" },
      equipment: ["full gym"],
      days_available: 4,
      session_minutes: 60,
      goal: { type: "fat_loss", target: "65 kg", by: addDays(start, 140) },
      activity: "desk job, 7k steps",
      diet_pattern: "none",
      allergies: [],
      dislikes: ["mushrooms"],
      cuisines: ["mediterranean"],
      cooking: { skill: "intermediate", weekday_minutes: 30, prep_day: "Sun" },
      budget: "moderate",
      macros: { kcal: 1850, protein_g: 140, carbs_g: 180, fat_g: 60, set_on: intakeDay },
      safety_flags: [],
      updated_on: intakeDay,
    },
  },
  {
    id: "preferences",
    kind: "preferences",
    data: { units: "metric", remember: true, time_zone: "America/Toronto", training_days: ["Mon", "Tue", "Thu", "Sat"] },
  },
  {
    id: "decisions",
    kind: "decisions",
    data: {
      items: [{ date: intakeDay, decision: "No barbell back squat; use goblet and box squats.", reason: "Left knee comfort." }],
    },
  },
  {
    id: `h-${intakeDay}-intake`,
    kind: "history",
    data: { date: intakeDay, type: "intake", summary: "Sample intake: fat loss with strength kept, 4 days a week." },
  },
  {
    id: `h-${intakeDay}-week-plan`,
    kind: "history",
    data: { date: intakeDay, type: "week_plan", week_start: start, summary: "Sample week: 4-day upper/lower and a Sunday meal prep." },
  },
  { id: `weigh-${intakeDay}`, kind: "weigh_in", data: { date: intakeDay, value: 72.4, unit: "kg", source: "claude" } },
  { id: `weigh-${start}`, kind: "weigh_in", data: { date: start, value: 72.0, unit: "kg", source: "claude" } },
  { id: `log-${start}`, kind: "log", data: { sets: { "Mon-0-0": true, "Mon-0-1": true, "Mon-0-2": true }, grocery: {} } },
  {
    id: "next",
    kind: "next",
    data: {
      made_at: `${intakeDay}T21:00:00Z`,
      week_start: start,
      items: [{ action: "Do this week's check-in", why: "It sets next week's plan.", when: end }],
    },
  },
  {
    id: `week-${start}`,
    kind: "week",
    data: { start, end, saved_at: `${intakeDay}T21:00:00Z`, data: week },
  },
];

// Dollar quoting keeps the JSON as it is; the tag can't appear inside it.
const json = (v: unknown) => {
  const text = JSON.stringify(v);
  if (text.includes("$sample$")) throw new Error("Sample data contains the quote tag.");
  return `$sample$${text}$sample$::jsonb`;
};
const lit = `'${email}'`;

const rows = docs.map((d) => `    ('${d.id}', '${d.kind}', ${json(d.data)})`).join(",\n");
process.stdout.write(`-- Elite Coach sample coaching for the directory reviewer. Made up; safe to share.
begin;
insert into coach.invites (email) values (${lit}) on conflict (email) do nothing;
do $check$ begin
  if not exists (select 1 from auth.users where lower(email) = ${lit} and email_confirmed_at is not null) then
    raise exception 'No confirmed account with that email yet: have the reviewer account sign in to the portal once first.';
  end if;
end $check$;
insert into coach.members (user_id, display_name)
  select id, 'Sample Reviewer' from auth.users where lower(email) = ${lit}
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into coach.documents (user_id, id, kind, data)
  select u.id, x.id, x.kind, x.data
  from auth.users u,
  (values
${rows}
  ) as x(id, kind, data)
  where lower(u.email) = ${lit}
  on conflict (user_id, id) do update set kind = excluded.kind, data = excluded.data, updated_at = now();
commit;
`);
