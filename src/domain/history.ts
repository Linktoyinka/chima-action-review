import { BASELINE_MINUTES } from './labels';
import { holdReasons } from './policy';
import type { AccountFlag, ActionKind, AgentAction, Policy } from './types';

/** Small seeded PRNG so the sample week is the same on every load and in tests. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KIND_MIX: [ActionKind, number][] = [
  ['refund', 0.38],
  ['plan_change', 0.17],
  ['payroll_rerun', 0.14],
  ['benefits_change', 0.13],
  ['bank_account_change', 0.1],
  ['tax_form_correction', 0.08],
];

const FLAG_RATE: [AccountFlag, number][] = [
  ['new_account', 0.09],
  ['multi_state', 0.14],
  ['tax_notice_open', 0.04],
  ['chargeback_history', 0.03],
];

export type HistoryAction = Pick<AgentAction, 'kind' | 'amount' | 'confidence' | 'agentSeconds'> & {
  day: number; // 0 = 6 days ago, 6 = today
  account: Pick<AgentAction['account'], 'flags'>;
};

export const DAYS = [
  'Thu Nov 27',
  'Fri Nov 28',
  'Sat Nov 29',
  'Sun Nov 30',
  'Mon Dec 1',
  'Tue Dec 2',
  'Wed Dec 3',
];
const PER_DAY = [171, 158, 64, 52, 236, 219, 204];

export function sampleWeek(seed = 20261203): HistoryAction[] {
  const rnd = mulberry32(seed);
  const out: HistoryAction[] = [];
  PER_DAY.forEach((count, day) => {
    for (let i = 0; i < count; i++) {
      let r = rnd();
      let kind: ActionKind = 'refund';
      for (const [k, w] of KIND_MIX) {
        if (r < w) {
          kind = k;
          break;
        }
        r -= w;
      }
      // Refund sizes are long-tailed: most are a fee or two, a few are plan or payroll sized.
      const amount =
        kind === 'refund' || kind === 'payroll_rerun'
          ? Math.round((25 + Math.pow(rnd(), 2.4) * (kind === 'refund' ? 900 : 2400)) * 100) / 100
          : undefined;
      const confidence = Math.min(0.995, 0.62 + Math.pow(rnd(), 0.45) * 0.38);
      const flags = FLAG_RATE.filter(([, p]) => rnd() < p).map(([f]) => f);
      out.push({
        day,
        kind,
        amount,
        confidence,
        agentSeconds: 6 + Math.round(rnd() * 26),
        account: { flags },
      });
    }
  });
  return out;
}

/** Minutes a reviewer spends on a held action: reading the trace and sources, not redoing the work. */
export const REVIEW_MINUTES = 2.5;

export interface Simulation {
  total: number;
  auto: number;
  held: number;
  byRule: Record<'kind' | 'refund_limit' | 'confidence' | 'flag', number>;
  byDay: { auto: number; held: number }[];
  baselineHours: number; // the same queries handled the old way
  nowHours: number; // agent time plus review time for held actions
}

export function simulate(history: HistoryAction[], policy: Policy): Simulation {
  const sim: Simulation = {
    total: history.length,
    auto: 0,
    held: 0,
    byRule: { kind: 0, refund_limit: 0, confidence: 0, flag: 0 },
    byDay: DAYS.map(() => ({ auto: 0, held: 0 })),
    baselineHours: 0,
    nowHours: 0,
  };
  for (const a of history) {
    const reasons = holdReasons(a, policy);
    const day = sim.byDay[a.day]!;
    const rules = new Set(reasons.map((r) => r.rule));
    rules.forEach((r) => sim.byRule[r]++);
    if (reasons.length) {
      sim.held++;
      day.held++;
    } else {
      sim.auto++;
      day.auto++;
    }
    sim.baselineHours += BASELINE_MINUTES[a.kind] / 60;
    sim.nowHours += a.agentSeconds / 3600 + (reasons.length ? REVIEW_MINUTES / 60 : 0);
  }
  return sim;
}
