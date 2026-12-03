import { describe, expect, it } from 'vitest';
import { sampleWeek, simulate } from './history';
import { DEFAULT_POLICY, holdReasons, isHeld, runCost } from './policy';
import { reviewReducer, type ReviewState } from './review';
import { MORE_ACTIONS } from './seed-more';
import { SEED_ACTIONS } from './seed';
import type { AgentAction } from './types';

const ALL = [...SEED_ACTIONS, ...MORE_ACTIONS];
const byId = (id: string) => ALL.find((a) => a.id === id) as AgentAction;

describe('holdReasons', () => {
  it('lets a small, confident refund run on its own', () => {
    expect(holdReasons(byId('act_8F21'), DEFAULT_POLICY)).toEqual([]);
  });

  it('holds a refund over the limit and names the limit', () => {
    const r = holdReasons(byId('act_8F49'), DEFAULT_POLICY);
    expect(r.map((x) => x.rule)).toEqual(['refund_limit']);
    expect(r[0]!.text).toContain('$512.80');
    expect(r[0]!.text).toContain('$150.00');
  });

  it('collects every reason that applies', () => {
    const rules = holdReasons(byId('act_8F40'), DEFAULT_POLICY).map((x) => x.rule);
    expect(rules).toEqual(['flag']);
    const strict = { ...DEFAULT_POLICY, refundAutoLimit: 100, minConfidence: 0.9 };
    expect(holdReasons(byId('act_8F40'), strict).map((x) => x.rule)).toEqual([
      'refund_limit',
      'confidence',
      'flag',
    ]);
  });

  it('holds kinds that always need review regardless of confidence', () => {
    expect(isHeld(byId('act_8F31'), DEFAULT_POLICY)).toBe(true);
    expect(isHeld(byId('act_8F31'), { ...DEFAULT_POLICY, alwaysReview: [] })).toBe(false);
  });

  it('raising the refund limit releases the refund', () => {
    expect(isHeld(byId('act_8F49'), { ...DEFAULT_POLICY, refundAutoLimit: 600 })).toBe(false);
  });
});

describe('runCost', () => {
  it('prices input and output tokens per million', () => {
    expect(runCost({ model: 'claude-haiku-5-5', tokensIn: 1_000_000, tokensOut: 0 })).toBeCloseTo(
      1,
    );
    expect(runCost({ model: 'claude-sonnet-5-5', tokensIn: 9840, tokensOut: 620 })).toBeCloseTo(
      0.03882,
      5,
    );
  });
});

describe('simulate', () => {
  const week = sampleWeek();

  it('is the same week every time', () => {
    expect(sampleWeek()).toEqual(week);
    expect(week).toHaveLength(1104);
  });

  it('splits every action into auto or held, per day too', () => {
    const s = simulate(week, DEFAULT_POLICY);
    expect(s.auto + s.held).toBe(s.total);
    expect(s.byDay.reduce((n, d) => n + d.auto + d.held, 0)).toBe(s.total);
    expect(s.nowHours).toBeLessThan(s.baselineHours);
  });

  it('holds more when the policy gets stricter', () => {
    const loose = simulate(week, { ...DEFAULT_POLICY, refundAutoLimit: 500, minConfidence: 0.7 });
    const strict = simulate(week, { ...DEFAULT_POLICY, refundAutoLimit: 50, minConfidence: 0.95 });
    expect(strict.held).toBeGreaterThan(loose.held);
    expect(strict.nowHours).toBeGreaterThan(loose.nowHours);
  });
});

describe('reviewReducer', () => {
  const start: ReviewState = { policy: DEFAULT_POLICY, decisions: {}, audit: [] };
  const at = '2026-12-03T10:30:00-08:00';

  it('records an approval with an edited amount in the audit log', () => {
    const s = reviewReducer(start, {
      type: 'approve',
      id: 'act_8F49',
      by: 'Dana K.',
      at,
      amount: 500,
      originalAmount: 512.8,
    });
    expect(s.decisions.act_8F49).toMatchObject({ status: 'approved', amount: 500, note: 'edited' });
    expect(s.audit[0]!.text).toBe('Dana K. approved with amount changed from $512.80 to $500.00');
  });

  it('needs a reason to reject, and decides only once', () => {
    expect(reviewReducer(start, { type: 'reject', id: 'x', by: 'Dana K.', at, reason: '  ' })).toBe(
      start,
    );
    const s = reviewReducer(start, {
      type: 'reject',
      id: 'x',
      by: 'Dana K.',
      at,
      reason: 'Needs a call',
    });
    expect(reviewReducer(s, { type: 'approve', id: 'x', by: 'Dana K.', at })).toBe(s);
  });

  it('undo returns the action to the queue and is audited', () => {
    const s1 = reviewReducer(start, { type: 'approve', id: 'a', by: 'Dana K.', at });
    const s2 = reviewReducer(s1, { type: 'undo', id: 'a', by: 'Dana K.', at });
    expect(s2.decisions.a).toBeUndefined();
    expect(s2.audit).toHaveLength(2);
  });
});
