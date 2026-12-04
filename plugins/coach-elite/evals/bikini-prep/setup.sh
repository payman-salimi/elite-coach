#!/bin/bash
# Writes a returning user's Coach Elite memory (files store) into the run's working directory.
set -e
mkdir -p coach-elite/sam/plans
cat > coach-elite/sam/profile.yaml <<'Y'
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
goal: {type: fat_loss, target: "66 kg", by: 2027-04-01}
activity: desk job, 7k steps
diet_pattern: none
allergies: [peanuts]
dislikes: [mushrooms]
cuisines: [persian, mediterranean]
household: [{who: self}]
cooking: {skill: intermediate, weekday_minutes: 30, prep_day: Sun}
budget: moderate
macros: {kcal: 1850, protein_g: 140, carbs_g: 180, fat_g: 60, set_on: TODAY}
safety_flags: []
updated_on: TODAY
Y
cat > coach-elite/sam/preferences.yaml <<'Y'
units: metric
remember: yes
export: page
plan_start_day: Mon
training_days: [Mon, Tue, Thu, Sat]
Y
cat > coach-elite/sam/decisions.yaml <<'Y'
[]
Y
cat > coach-elite/sam/history.yaml <<'Y'
- date: TODAY
  type: intake
  summary: "First intake: fat loss to 66 kg by April, 4 days a week."
Y
sed -i "s/TODAY/$(date +%F)/" coach-elite/sam/*.yaml
