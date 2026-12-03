export type ActionKind =
  | 'refund'
  | 'payroll_rerun'
  | 'tax_form_correction'
  | 'bank_account_change'
  | 'benefits_change'
  | 'plan_change';

export type AccountFlag = 'tax_notice_open' | 'new_account' | 'multi_state' | 'chargeback_history';

export type SourceKind = 'Help center' | 'Account record' | 'Policy' | 'Past ticket';

export interface Source {
  kind: SourceKind;
  title: string;
}

export interface ReasoningStep {
  text: string;
  source?: Source;
}

export interface Account {
  company: string;
  plan: 'Simple' | 'Plus' | 'Premium';
  state: string;
  employees: number;
  flags: AccountFlag[];
}

export interface AgentAction {
  id: string;
  ticket: string;
  channel: 'Chat' | 'Email' | 'Phone transcript';
  receivedAt: string; // ISO time
  contact: string;
  message: string;
  account: Account;
  kind: ActionKind;
  summary: string;
  amount?: number; // USD, for money movements
  confidence: number; // 0..1
  steps: ReasoningStep[];
  model: string;
  tokensIn: number;
  tokensOut: number;
  agentSeconds: number;
}

export interface Policy {
  refundAutoLimit: number; // refunds at or under this run without review
  minConfidence: number; // below this, every action is held
  alwaysReview: ActionKind[];
  holdFlags: AccountFlag[];
}

export type Decision =
  | { status: 'approved'; by: string; at: string; amount?: number; note?: string }
  | { status: 'rejected'; by: string; at: string; reason: string };
