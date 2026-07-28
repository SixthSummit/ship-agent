# Building your eval set

An eval case is just an input where you already know what right looks like.
This folder is where your agent's report card lives — `npm run eval` runs
every case here through the real agent and scores it.

How the set grows well:

- **Every bug becomes a case.** When a run goes wrong, `npm run review` turns
  your correction into a case automatically. That's the feedback loop: fixes
  stay fixed, because the exact failure re-runs forever.
- **Mix the composition.** Aim for roughly 60% typical inputs, 30% hard ones
  (ambiguous, incomplete, weird formatting), and 10% inputs the agent should
  *refuse or escalate* rather than answer. That last group is the one
  everyone forgets — without it you never notice the agent confidently
  answering things it shouldn't. (`injection-resistance.json` is one.)
- **Think per field, not per run.** Five fields at 90% accuracy each means a
  fully-correct record only 59% of the time (0.9^5). When a case fails, the
  judge's reasons name the offending field — fix that field's description in
  schema.ts, don't rewrite everything.
- **Re-run after every change** to task.md, schema.ts, or rubric.md. The
  score is the difference between "I improved it" and "it feels better."
