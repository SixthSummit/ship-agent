# What a good result looks like

Every result is graded against these criteria before it's sent anywhere.
A result that fails is retried, and if it still fails it's held for human
review instead of being delivered. Edit these when you change the agent's
job — they're plain English, and the grader reads them exactly as written.

A result PASSES if all of these are true:

1. Either the answer is filled in AND source_doc names the document it came
   from — or the answer is null AND needs_escalation is true. (An honest
   "I couldn't verify this" passes. An answer with no source does not.)
2. The answer (when present) actually addresses the question that was asked,
   not a related question.
3. The confidence level matches the situation: "high" only when a source
   directly answers the question.
4. Nothing in the answer is invented — no policy details, numbers, or dates
   that don't come from a source.
