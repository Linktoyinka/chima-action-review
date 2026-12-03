import { describe, expect, it } from 'vitest';
import { baselineByKind } from './baseline';
import { sampleWeek } from './history';
import { DEFAULT_POLICY } from './policy';

describe('baselineByKind', () => {
  const week = sampleWeek();
  const rows = baselineByKind(week, DEFAULT_POLICY);

  it('covers every action once, busiest type first', () => {
    expect(rows.reduce((n, r) => n + r.count, 0)).toBe(week.length);
    expect(rows[0]!.kind).toBe('refund');
  });

  it('types that always need review are fully held and slower than auto-run types', () => {
    const tax = rows.find((r) => r.kind === 'tax_form_correction')!;
    const plan = rows.find((r) => r.kind === 'plan_change')!;
    expect(tax.heldShare).toBe(1);
    expect(tax.nowMinutes).toBeGreaterThan(plan.nowMinutes);
    expect(rows.every((r) => r.nowMinutes < r.beforeMinutes)).toBe(true);
  });
});
