import type { Decision, Policy } from './types';

export interface AuditEntry {
  at: string;
  actionId: string;
  text: string;
}

export interface ReviewState {
  policy: Policy;
  decisions: Record<string, Decision>;
  audit: AuditEntry[];
}

export type ReviewEvent =
  | {
      type: 'approve';
      id: string;
      by: string;
      at: string;
      amount?: number;
      originalAmount?: number;
    }
  | { type: 'reject'; id: string; by: string; at: string; reason: string }
  | { type: 'undo'; id: string; by: string; at: string }
  | { type: 'policy'; policy: Policy; by: string; at: string; change: string };

const money = (n: number) => `$${n.toFixed(2)}`;

export function reviewReducer(state: ReviewState, e: ReviewEvent): ReviewState {
  switch (e.type) {
    case 'approve': {
      if (state.decisions[e.id]) return state;
      const edited =
        e.amount !== undefined && e.originalAmount !== undefined && e.amount !== e.originalAmount;
      return {
        ...state,
        decisions: {
          ...state.decisions,
          [e.id]: {
            status: 'approved',
            by: e.by,
            at: e.at,
            amount: e.amount,
            note: edited ? 'edited' : undefined,
          },
        },
        audit: [
          {
            at: e.at,
            actionId: e.id,
            text: edited
              ? `${e.by} approved with amount changed from ${money(e.originalAmount!)} to ${money(e.amount!)}`
              : `${e.by} approved`,
          },
          ...state.audit,
        ],
      };
    }
    case 'reject': {
      if (state.decisions[e.id] || !e.reason.trim()) return state;
      return {
        ...state,
        decisions: {
          ...state.decisions,
          [e.id]: { status: 'rejected', by: e.by, at: e.at, reason: e.reason },
        },
        audit: [
          { at: e.at, actionId: e.id, text: `${e.by} rejected: ${e.reason}` },
          ...state.audit,
        ],
      };
    }
    case 'undo': {
      if (!state.decisions[e.id]) return state;
      const decisions = { ...state.decisions };
      delete decisions[e.id];
      return {
        ...state,
        decisions,
        audit: [{ at: e.at, actionId: e.id, text: `${e.by} undid the decision` }, ...state.audit],
      };
    }
    case 'policy':
      return {
        ...state,
        policy: e.policy,
        audit: [
          { at: e.at, actionId: 'policy', text: `${e.by} changed policy: ${e.change}` },
          ...state.audit,
        ],
      };
  }
}
