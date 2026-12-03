import type { AccountFlag, ActionKind } from './types';

export const KIND_LABEL: Record<ActionKind, string> = {
  refund: 'Refund',
  payroll_rerun: 'Payroll re-run',
  tax_form_correction: 'Tax form correction',
  bank_account_change: 'Bank account change',
  benefits_change: 'Benefits change',
  plan_change: 'Plan change',
};

export const FLAG_LABEL: Record<AccountFlag, string> = {
  tax_notice_open: 'Open tax agency notice',
  new_account: 'Account under 60 days old',
  multi_state: 'Employees in more than one state',
  chargeback_history: 'Chargeback in the last year',
};

/** Median minutes a support specialist took per query type before agents (sample baseline). */
export const BASELINE_MINUTES: Record<ActionKind, number> = {
  refund: 18,
  payroll_rerun: 41,
  tax_form_correction: 33,
  bank_account_change: 26,
  benefits_change: 29,
  plan_change: 12,
};

/** Price per million tokens, input and output, for the sample model mix. */
export const MODEL_PRICE: Record<string, { in: number; out: number }> = {
  'claude-sonnet-5-5': { in: 3, out: 15 },
  'claude-haiku-5-5': { in: 1, out: 5 },
  'gpt-5.1': { in: 1.25, out: 10 },
};
