#!/usr/bin/env python3
"""Build the "Your week" plan page from a week data file.

Reads a week JSON in the shape documented in ../references/week-data.md, checks it,
and writes the page from ../assets/week-page.html with the data embedded.

Usage:
  python3 build_week_page.py week.json --out coach-elite/sam/plans/2026-12-07-week.html
  python3 build_week_page.py week.json --out week.html --standalone

  --standalone  wraps the page in a full HTML document so it opens straight from a file in a
                browser. Leave it off for a page you publish with the Artifact tool, which adds
                the document skeleton itself.
  --check       only checks the data and prints the problems; writes nothing.

No third-party packages needed. Exit code 1 means the data has problems; they are printed.
"""

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TEMPLATE = HERE.parent / "assets" / "week-page.html"
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def check(d):
    """Return a list of plain problems with the week data. Empty means it is fine."""
    p = []

    def need(obj, keys, where):
        for k in keys:
            if not isinstance(obj, dict) or obj.get(k) in (None, ""):
                p.append(f"{where}: missing '{k}'")

    need(d, ["version", "user", "week"], "top level")
    need(d.get("week", {}), ["start", "end"], "week")
    need(d.get("user", {}), ["name"], "user")
    if not d.get("training") and not d.get("meals"):
        p.append("top level: needs 'training', 'meals', or both")

    t = d.get("training") or {}
    for i, day in enumerate(t.get("days", [])):
        w = f"training.days[{i}]"
        need(day, ["day", "date", "name"], w)
        if day.get("day") not in DAYS:
            p.append(f"{w}: day must be one of {', '.join(DAYS)}")
        for j, e in enumerate(day.get("exercises", [])):
            need(e, ["name", "sets", "reps"], f"{w}.exercises[{j}]")

    m = d.get("meals") or {}
    if m:
        need(m.get("targets", {}), ["training_day", "rest_day"], "meals.targets")
    for i, day in enumerate(m.get("days", [])):
        w = f"meals.days[{i}]"
        need(day, ["day", "date", "type", "meals", "totals"], w)
        if day.get("type") not in ("training", "rest"):
            p.append(f"{w}: type must be 'training' or 'rest'")
        tot = day.get("totals") or {}
        meals = day.get("meals") or []
        for j, x in enumerate(meals):
            need(x, ["slot", "name", "kcal", "protein_g", "carbs_g", "fat_g"], f"{w}.meals[{j}]")
        if meals and tot:
            for k in ("kcal", "protein_g", "carbs_g", "fat_g"):
                s = sum(float(x.get(k) or 0) for x in meals)
                if abs(s - float(tot.get(k) or 0)) > max(2, 0.02 * s):
                    p.append(f"{w}: totals.{k} is {tot.get(k)} but the meals add up to {round(s)}")
    for i, prep in enumerate(m.get("prep", [])):
        need(prep, ["day", "date", "minutes", "steps"], f"meals.prep[{i}]")

    g = d.get("grocery") or {}
    for i, s in enumerate(g.get("sections", [])):
        need(s, ["name", "items"], f"grocery.sections[{i}]")

    td = set(t.get("training_days") or [x.get("day") for x in t.get("days", [])])
    for day in m.get("days", []):
        if td and day.get("type") == "training" and day.get("day") not in td:
            p.append(f"meals.days: {day.get('day')} is a training day for food but has no session")
    return p


def render(d, standalone=False):
    html = TEMPLATE.read_text(encoding="utf-8")
    name = d["user"]["name"]
    title = f"{name}'s week" if name else "Your week"
    data = json.dumps(d, ensure_ascii=False).replace("<", "\\u003c")
    html = html.replace("{{TITLE}}", title.replace("<", "").replace("&", "and")).replace("{{WEEK_DATA}}", data)
    if standalone:
        html = (
            "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">"
            "</head><body>" + html + "</body></html>"
        )
    return html


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("week", help="week data JSON file")
    ap.add_argument("--out", help="where to write the page (.html)")
    ap.add_argument("--standalone", action="store_true", help="full HTML document for opening from a file")
    ap.add_argument("--check", action="store_true", help="only check the data")
    a = ap.parse_args()

    d = json.loads(Path(a.week).read_text(encoding="utf-8"))
    problems = check(d)
    if problems:
        print("The week data has problems:", file=sys.stderr)
        for x in problems:
            print("  - " + x, file=sys.stderr)
        sys.exit(1)
    if a.check:
        print("The week data is fine.")
        return
    if not a.out:
        ap.error("--out is required unless you pass --check")
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render(d, a.standalone), encoding="utf-8")
    print(out)


if __name__ == "__main__":
    main()
