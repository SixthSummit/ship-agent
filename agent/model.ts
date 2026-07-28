// ============================================================================
// THE MODEL — which brain runs each job, and what it costs
// ============================================================================
//
// "Which model should my agent use?" is the wrong question. The right
// question is "which model for which job?" — this repo makes three different
// kinds of LLM call, and they don't all deserve the same brain:
//
//   agent  the actual judgment — this is the product. Spend here.
//   judge  grades each result against rubric.md — cheap check, runs every time.
//   learn  rewrites your task.md from feedback — rare, worth the best model.
//
// Two rules before you change anything:
//
//   1. EFFORT BEFORE MODEL. On claude-opus-5, `effort` is the finer dial:
//      'low' | 'medium' | 'high' | 'xhigh' | 'max'. If runs feel slow or
//      expensive, drop effort first — downgrading the model changes the
//      quality of judgment, dropping effort mostly changes how long it
//      deliberates.
//
//   2. LOOK AT THE NUMBER. Every run prints its real cost at the end.
//      Decide with that, not vibes.
//
// There is deliberately no auto-routing or fallback logic here. Model choice
// is a human decision with a visible price tag.

export const MODELS = {
  agent: { id: 'claude-opus-5', effort: 'medium' },
  // Cheaper alternatives for the agent, if the numbers say so:
  //   { id: 'claude-sonnet-5' }   nearly as good, 40% cheaper
  //   { id: 'claude-haiku-4-5' }  fastest, weakest judgment — fine for pure extraction

  // A cheaper judge than worker is a deliberate tradeoff — grading against an
  // explicit rubric is easier than the work itself. For high-stakes output,
  // flip it: make the judge your STRONGEST model and let the worker be cheap.
  judge: { id: 'claude-haiku-4-5' },

  learn: { id: 'claude-opus-5' },
} as const;

// Dollars per million tokens (input / output). Used to print the real cost
// of every run. Source: platform.claude.com pricing, July 2026.
export const PRICES: Record<string, { in: number; out: number }> = {
  'claude-opus-5': { in: 5, out: 25 },
  'claude-sonnet-5': { in: 3, out: 15 }, // intro $2/$10 through 2026-08-31
  'claude-haiku-4-5': { in: 1, out: 5 },
};

export function costOf(modelId: string, inputTokens: number, outputTokens: number): number {
  const p = PRICES[modelId] ?? { in: 5, out: 25 };
  return (inputTokens * p.in + outputTokens * p.out) / 1_000_000;
}
