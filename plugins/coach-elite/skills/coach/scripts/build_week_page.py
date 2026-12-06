#!/usr/bin/env python3
"""Build the "Your week" plan page from a week data file.

Reads a week JSON in the shape documented in ../references/week-data.md, checks it,
and writes the page from ../assets/week-page.html with the data embedded.

Usage:
  python3 build_week_page.py week.json --check
  python3 build_week_page.py week.json --out coach-elite/sam/plans/2026-12-07-week.html
  python3 build_week_page.py week.json --out week.html --standalone
  python3 build_week_page.py week.json --hub-doc week-doc.json
  python3 build_week_page.py --hub --out hub.html

  --standalone  wraps the page in a full HTML document so it opens straight from a file in a
                browser. Leave it off for a page you publish with the Artifact tool, which adds
                the document skeleton itself.
  --check       only checks the data and prints the problems; writes nothing.
  --hub-doc     writes the database document for this week in the Coach Hub
                (data/users/<id>/week-<start>): {kind, start, end, saved_at, data}.
  --hub         builds the Coach Hub page itself. It holds no data: it reads each person's
                weeks, ticks, weigh-ins and memory from their private part of the hub's database.

No third-party packages needed. Exit code 1 means the data has problems; they are printed.
"""

import argparse
import datetime as dt
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TEMPLATE = HERE.parent / "assets" / "week-page.html"
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
MACROS = ["kcal", "protein_g", "carbs_g", "fat_g"]


def _num(v):
    """A plain number, or None for text, booleans, NaN and infinity."""
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        return None
    return v if math.isfinite(v) else None


def _date(v):
    """A date written exactly as YYYY-MM-DD, or None."""
    if not isinstance(v, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
        return None
    try:
        return dt.date.fromisoformat(v)
    except ValueError:
        return None


def check(d):
    """Return a list of plain problems with the week data. Empty means it is fine."""
    p = []
    if not isinstance(d, dict):
        return ["top level: must be an object"]

    def obj(v, where):
        if v is None:
            return {}
        if not isinstance(v, dict):
            p.append(f"{where}: must be an object")
            return {}
        return v

    def arr(v, where):
        if v is None:
            return []
        if not isinstance(v, list):
            p.append(f"{where}: must be a list")
            return []
        return v

    def need(o, keys, where):
        for k in keys:
            if not isinstance(o, dict) or o.get(k) in (None, ""):
                p.append(f"{where}: missing '{k}'")

    need(d, ["version", "user", "week"], "top level")
    week = obj(d.get("week"), "week")
    need(week, ["start", "end"], "week")
    need(obj(d.get("user"), "user"), ["name"], "user")
    if not d.get("training") and not d.get("meals"):
        p.append("top level: needs 'training', 'meals', or both")

    start, end = _date(week.get("start")), _date(week.get("end"))
    if week.get("start") and not start:
        p.append("week: start must be a date like 2026-12-07")
    if week.get("end") and not end:
        p.append("week: end must be a date like 2026-12-13")
    if start and end and end != start + dt.timedelta(days=6):
        p.append(f"week: end must be 6 days after start ({start + dt.timedelta(days=6)})")
    if week.get("checkin") and start and _date(week.get("checkin")) not in [start + dt.timedelta(days=i) for i in range(7)]:
        p.append("week: checkin must be a date inside the week")

    def check_day(day, w, seen, in_week=True):
        name = day.get("day")
        if name not in DAYS:
            p.append(f"{w}: day must be one of {', '.join(DAYS)}")
        elif name in seen:
            p.append(f"{w}: {name} appears twice")
        else:
            seen.add(name)
        date = _date(day.get("date"))
        if day.get("date") and not date:
            p.append(f"{w}: date must be a date like 2026-12-07")
        elif date and name in DAYS and DAYS[date.weekday()] != name:
            p.append(f"{w}: {day.get('date')} is a {DAYS[date.weekday()]}, not a {name}")
        elif date and in_week and start and not (start <= date <= start + dt.timedelta(days=6)):
            p.append(f"{w}: {day.get('date')} is outside the week")

    t = obj(d.get("training"), "training")
    seen = set()
    for i, day in enumerate(arr(t.get("days"), "training.days")):
        w = f"training.days[{i}]"
        if not isinstance(day, dict):
            p.append(f"{w}: must be an object")
            continue
        need(day, ["day", "date", "name"], w)
        check_day(day, w, seen)
        for j, e in enumerate(arr(day.get("exercises"), f"{w}.exercises")):
            need(e, ["name", "sets", "reps"], f"{w}.exercises[{j}]")
    for x in arr(t.get("training_days"), "training.training_days"):
        if x not in DAYS:
            p.append(f"training.training_days: '{x}' must be one of {', '.join(DAYS)}")

    m = obj(d.get("meals"), "meals")
    if m:
        targets = obj(m.get("targets"), "meals.targets")
        need(targets, ["training_day", "rest_day"], "meals.targets")
        for kind in ("training_day", "rest_day"):
            tg = targets.get(kind)
            if isinstance(tg, dict):
                for k in MACROS:
                    if _num(tg.get(k)) is None:
                        p.append(f"meals.targets.{kind}.{k} must be a number")
    seen = set()
    for i, day in enumerate(arr(m.get("days"), "meals.days")):
        w = f"meals.days[{i}]"
        if not isinstance(day, dict):
            p.append(f"{w}: must be an object")
            continue
        need(day, ["day", "date", "type", "meals", "totals"], w)
        check_day(day, w, seen)
        if day.get("type") not in ("training", "rest"):
            p.append(f"{w}: type must be 'training' or 'rest'")
        own = day.get("targets")
        if own is not None:
            own = obj(own, f"{w}.targets")
            for k in MACROS:
                if own and _num(own.get(k)) is None:
                    p.append(f"{w}.targets.{k} must be a number")
        tot = obj(day.get("totals"), f"{w}.totals")
        meals = arr(day.get("meals"), f"{w}.meals")
        ok = True
        for j, x in enumerate(meals):
            need(x, ["slot", "name"] + MACROS, f"{w}.meals[{j}]")
            for k in MACROS:
                if isinstance(x, dict) and x.get(k) not in (None, "") and _num(x.get(k)) is None:
                    p.append(f"{w}.meals[{j}].{k} must be a number")
                    ok = False
        for k in MACROS:
            if tot and tot.get(k) not in (None, "") and _num(tot.get(k)) is None:
                p.append(f"{w}.totals.{k} must be a number")
                ok = False
        if meals and tot and ok:
            for k in MACROS:
                s = sum(_num(x.get(k)) or 0 for x in meals if isinstance(x, dict))
                if abs(s - (_num(tot.get(k)) or 0)) > max(2, 0.02 * s):
                    p.append(f"{w}: totals.{k} is {tot.get(k)} but the meals add up to {round(s)}")
    for i, prep in enumerate(arr(m.get("prep"), "meals.prep")):
        w = f"meals.prep[{i}]"
        need(prep, ["day", "date", "minutes", "steps"], w)
        if isinstance(prep, dict):
            check_day(prep, w, set(), in_week=False)
            if prep.get("minutes") not in (None, "") and _num(prep.get("minutes")) is None:
                p.append(f"{w}.minutes must be a number")

    g = obj(d.get("grocery"), "grocery")
    for i, s in enumerate(arr(g.get("sections"), "grocery.sections")):
        need(s, ["name", "items"], f"grocery.sections[{i}]")

    pr = obj(d.get("progress"), "progress")
    for i, x in enumerate(arr(pr.get("weight"), "progress.weight")):
        if not isinstance(x, dict) or not _date(x.get("date")) or _num(x.get("value")) is None:
            p.append(f"progress.weight[{i}]: needs a date and a number value")

    if p:
        return p
    tdays = [x for x in arr(t.get("days"), "") if isinstance(x, dict)]
    td = set(t.get("training_days") or [x.get("day") for x in tdays])
    if td:
        for day in m.get("days") or []:
            if day.get("type") == "training" and day.get("day") not in td:
                p.append(f"meals.days: {day.get('day')} is a training day for food but has no session")
            if day.get("type") == "rest" and day.get("day") in td:
                p.append(f"meals.days: {day.get('day')} has a session but is a rest day for food")
    return p


def render(d, standalone=False):
    """The page for one week, or the Coach Hub page when d is None."""
    html = TEMPLATE.read_text(encoding="utf-8")
    if d is None:
        title, data = "Coach Hub", "null"
    else:
        name = d["user"]["name"]
        title = f"{name}'s week" if name else "Your week"
        data = json.dumps(d, ensure_ascii=False, allow_nan=False).replace("<", "\\u003c")
    title = title.replace("<", "").replace("&", "and").replace("{", "").replace("}", "")
    parts = {"TITLE": title, "WEEK_DATA": data}
    html = re.sub(r"\{\{(TITLE|WEEK_DATA)\}\}", lambda x: parts[x.group(1)], html)
    if standalone:
        html = (
            "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">"
            "</head><body>" + html + "</body></html>"
        )
    return html


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("week", nargs="?", help="week data JSON file")
    ap.add_argument("--out", help="where to write the page (.html)")
    ap.add_argument("--standalone", action="store_true", help="full HTML document for opening from a file")
    ap.add_argument("--check", action="store_true", help="only check the data")
    ap.add_argument("--hub", action="store_true", help="build the Coach Hub page (no week data)")
    ap.add_argument("--hub-doc", help="write the week's Coach Hub database document here")
    a = ap.parse_args()

    if a.hub:
        if a.week or a.check or a.hub_doc:
            ap.error("--hub builds the empty hub page: leave out the week file, --check and --hub-doc")
        if not a.out:
            ap.error("--hub needs --out")
        out = Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render(None, a.standalone), encoding="utf-8")
        print(out)
        return
    if not a.week:
        ap.error("give a week data file, or --hub")

    try:
        d = json.loads(Path(a.week).read_text(encoding="utf-8"), parse_constant=lambda c: float("nan"))
    except (OSError, ValueError) as e:
        print(f"The week data could not be read: {e}", file=sys.stderr)
        sys.exit(1)
    problems = check(d)
    if problems:
        print("The week data has problems:", file=sys.stderr)
        for x in problems:
            print("  - " + x, file=sys.stderr)
        sys.exit(1)
    if a.check:
        print("The week data is fine.")
        if a.hub_doc or a.out:
            print("Nothing was written: --check only checks.", file=sys.stderr)
        return
    if a.hub_doc:
        doc = {"kind": "week", "start": d["week"]["start"], "end": d["week"]["end"],
               "saved_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "data": d}
        body = json.dumps(doc, ensure_ascii=False, allow_nan=False)
        if len(body.encode("utf-8")) > 250_000:
            print("The week is too large for one hub document (250 KB). Shorten recipes or notes.", file=sys.stderr)
            sys.exit(1)
        Path(a.hub_doc).parent.mkdir(parents=True, exist_ok=True)
        Path(a.hub_doc).write_text(body, encoding="utf-8")
        print(f"{a.hub_doc}  (write it to data/users/<id>/week-{d['week']['start']})")
        if not a.out:
            return
    if not a.out:
        ap.error("--out is required unless you pass --check or --hub-doc")
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render(d, a.standalone), encoding="utf-8")
    print(out)


if __name__ == "__main__":
    main()
