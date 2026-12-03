import { FLAG_LABEL, KIND_LABEL, MODEL_PRICE } from './labels';
import type { AgentAction, Policy } from './types';

/** The fields policy looks at, so simulated history can be checked without full tickets. */
export type Checkable = Pick<AgentAction, 'kind' | 'amount' | 'confidence'> & {
  account: Pick<AgentAction['account'], 'flags'>;
};

export const DEFAULT_POLICY: Policy = {
  refundAutoLimit: 150,
  minConfidence: 0.85,
  alwaysReview: ['bank_account_change', 'tax_form_correction'],
  holdFlags: ['tax_notice_open', 'chargeback_history'],
};

export type HoldReason =
  | { rule: 'refund_limit'; text: string }
  | { rule: 'confidence'; text: string }
  | { rule: 'kind'; text: string }
  | { rule: 'flag'; text: string };

const usd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

/** Why policy holds this action for a person. An empty list means the agent may act on its own. */
export function holdReasons(action: Checkable, policy: Policy): HoldReason[] {
  const reasons: HoldReason[] = [];
  if (policy.alwaysReview.includes(action.kind)) {
    reasons.push({ rule: 'kind', text: `${KIND_LABEL[action.kind]} always needs a reviewer` });
  }
  if (action.kind === 'refund' && (action.amount ?? 0) > policy.refundAutoLimit) {
    reasons.push({
      rule: 'refund_limit',
      text: `Refund of ${usd(action.amount ?? 0)} is over the ${usd(policy.refundAutoLimit)} limit`,
    });
  }
  if (action.confidence < policy.minConfidence) {
    reasons.push({
      rule: 'confidence',
      text: `Agent confidence ${Math.round(action.confidence * 100)}% is under ${Math.round(policy.minConfidence * 100)}%`,
    });
  }
  for (const flag of action.account.flags) {
    if (policy.holdFlags.includes(flag)) reasons.push({ rule: 'flag', text: FLAG_LABEL[flag] });
  }
  return reasons;
}

export const isHeld = (action: Checkable, policy: Policy) => holdReasons(action, policy).length > 0;

export function runCost(action: Pick<AgentAction, 'model' | 'tokensIn' | 'tokensOut'>): number {
  const price = MODEL_PRICE[action.model] ?? { in: 3, out: 15 };
  return (action.tokensIn * price.in + action.tokensOut * price.out) / 1_000_000;
}

export { usd };
