#!/bin/bash
# Writes a returning user's Coach Elite memory (the files store) into the run's working directory.
# Portable: dates come from python3, so it works with GNU and BSD tools alike.
set -e
TODAY=$(python3 -c 'import datetime;print(datetime.date.today())')
LAST_MON=$(python3 -c 'import datetime as d;t=d.date.today();print(t-d.timedelta(days=t.weekday()+7))')
PLANNED=$(python3 -c 'import datetime as d;t=d.date.today();print(t-d.timedelta(days=t.weekday()+8))')
GOAL_BY=$(python3 -c 'import datetime as d;print(d.date.today()+d.timedelta(days=150))')
mkdir -p coach-elite/sam/plans
cat > coach-elite/sam/profile.yaml <<Y
name: Sam
units: metric
age: 34
sex: female
height_cm: 168
weight_kg: 72
weight_trend: "down 2 kg in 6 weeks"
par_q: {q1: no, q2: no, q3: no, q4: no, q5: no, q6: no, q7: no}
conditions: []
medications: []
injuries: [{area: knee, side: left, detail: "sore after long runs in 2025", status: resolved}]
pregnancy: none
training_history: "2 years, 3x/week, gym"
working_weights: {squat: "60 kg x 5", bench: "40 kg x 5", deadlift: "80 kg x 5"}
equipment: [full gym]
days_available: 4
session_minutes: 60
goal: {type: fat_loss, target: "66 kg", by: $GOAL_BY}
activity: desk job, 7k steps
diet_pattern: none
allergies: [peanuts]
dislikes: [mushrooms]
cuisines: [persian, mediterranean]
household: [{who: self}]
cooking: {skill: intermediate, weekday_minutes: 30, prep_day: Sun}
budget: moderate
macros: {kcal: 1850, protein_g: 140, carbs_g: 180, fat_g: 60, set_on: $TODAY}
safety_flags: []
updated_on: $TODAY
Y
cat > coach-elite/sam/preferences.yaml <<Y
units: metric
remember: yes
export: page
plan_start_day: Mon
training_days: [Mon, Tue, Thu, Sat]
Y
echo "[]" > coach-elite/sam/decisions.yaml
cat > coach-elite/sam/history.yaml <<Y
- date: $PLANNED
  type: intake
  summary: "First intake: fat loss to 66 kg, 4 days a week."
- date: $PLANNED
  type: week_plan
  week_start: $LAST_MON
  summary: "4-day upper/lower at a gym and Persian meal prep, block week 1 of 5."
  file: coach-elite/sam/plans/$LAST_MON-workout.json
Y
cat > coach-elite/sam/plans/$LAST_MON-workout.json <<Y
{"week_start": "$LAST_MON", "split": "4-day upper/lower", "block_week": 1,
 "days": [
  {"day": "Mon", "name": "Upper A", "exercises": ["Bench press 3 x 6-8", "Seated cable row 3 x 10", "Lateral raise 3 x 12"]},
  {"day": "Tue", "name": "Lower A", "exercises": ["Back squat 3 x 6-8", "Romanian deadlift 3 x 8", "Leg curl 3 x 12"]},
  {"day": "Thu", "name": "Upper B", "exercises": ["Overhead press 3 x 8", "Lat pulldown 3 x 10", "Incline dumbbell press 3 x 10"]},
  {"day": "Sat", "name": "Lower B", "exercises": ["Deadlift 3 x 5", "Leg press 3 x 10", "Walking lunge 3 x 10 each"]}
 ]}
Y
