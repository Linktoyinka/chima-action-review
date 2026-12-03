import type { HistoryAction } from './history';
import { REVIEW_MINUTES } from './history';
import { BASELINE_MINUTES, MODEL_PRICE } from './labels';
import { holdReasons } from './policy';
import type { ActionKind, Policy } from './types';

/** Typical model and token use per action type in the sample deployment. */
export const KIND_RUN: Record<ActionKind, { model: string; tokensIn: number; tokensOut: number }> =
  {
    refund: { model: 'claude-haiku-5-5', tokensIn: 6800, tokensOut: 420 },
    plan_change: { model: 'claude-haiku-5-5', tokensIn: 5100, tokensOut: 300 },
    payroll_rerun: { model: 'claude-sonnet-5-5', tokensIn: 13900, tokensOut: 900 },
    benefits_change: { model: 'gpt-5.1', tokensIn: 11200, tokensOut: 740 },
    bank_account_change: { model: 'claude-sonnet-5-5', tokensIn: 9700, tokensOut: 610 },
    tax_form_correction: { model: 'claude-sonnet-5-5', tokensIn: 8900, tokensOut: 560 },
  };

export interface KindBaseline {
  kind: ActionKind;
  count: number;
  heldShare: number;
  beforeMinutes: number;
  nowMinutes: number;
  modelCost: number; // total for the week, USD
}

export function baselineByKind(history: HistoryAction[], policy: Policy): KindBaseline[] {
  const rows = new Map<ActionKind, { count: number; held: number; minutes: number }>();
  for (const a of history) {
    const r = rows.get(a.kind) ?? { count: 0, held: 0, minutes: 0 };
    const held = holdReasons(a, policy).length > 0;
    r.count++;
    if (held) r.held++;
    r.minutes += a.agentSeconds / 60 + (held ? REVIEW_MINUTES : 0);
    rows.set(a.kind, r);
  }
  return [...rows.entries()]
    .map(([kind, r]) => {
      const run = KIND_RUN[kind];
      const price = MODEL_PRICE[run.model]!;
      const perRun = (run.tokensIn * price.in + run.tokensOut * price.out) / 1_000_000;
      return {
        kind,
        count: r.count,
        heldShare: r.held / r.count,
        beforeMinutes: BASELINE_MINUTES[kind],
        nowMinutes: r.minutes / r.count,
        modelCost: perRun * r.count,
      };
    })
    .sort((a, b) => b.count - a.count);
}
