import type { AgentAction } from './types';

/** Sample queue: support tickets for a payroll and HR platform where Chi Nexus proposes account actions. */
export const SEED_ACTIONS: AgentAction[] = [
  {
    id: 'act_8F21',
    ticket: '#418207',
    channel: 'Chat',
    receivedAt: '2026-12-03T08:12:00-08:00',
    contact: 'Renata Ostrander',
    message:
      'We were charged the off-cycle payroll fee twice for the Nov 26 bonus run. We only ran it once. Can you take one of them off?',
    account: {
      company: 'Ostrander Family Dental',
      plan: 'Plus',
      state: 'ID',
      employees: 14,
      flags: [],
    },
    kind: 'refund',
    summary: 'Refund one duplicate off-cycle payroll fee',
    amount: 45,
    confidence: 0.97,
    steps: [
      {
        text: 'Found two off-cycle fee charges of $45.00 on Nov 26, 9 seconds apart, for one payroll run (PR-77310).',
        source: { kind: 'Account record', title: 'Billing ledger, Nov 2026' },
      },
      {
        text: 'One payroll run means one fee; the second charge is a duplicate.',
        source: { kind: 'Help center', title: 'Off-cycle payroll fees' },
      },
      {
        text: 'Duplicate charges are refunded in full to the card on file.',
        source: { kind: 'Policy', title: 'Billing corrections v4' },
      },
    ],
    model: 'claude-haiku-5-5',
    tokensIn: 6120,
    tokensOut: 410,
    agentSeconds: 11,
  },
  {
    id: 'act_8F27',
    ticket: '#418219',
    channel: 'Email',
    receivedAt: '2026-12-03T08:31:00-08:00',
    contact: 'Mateo Fernhill',
    message:
      "Our bookkeeper changed banks. Please switch the payroll funding account to the new First Interstate account before Friday's run. Details attached.",
    account: {
      company: 'Fernhill Coffee Roasters',
      plan: 'Simple',
      state: 'MT',
      employees: 9,
      flags: ['new_account'],
    },
    kind: 'bank_account_change',
    summary: 'Change payroll funding account to First Interstate Bank ending 4471',
    confidence: 0.91,
    steps: [
      {
        text: 'Request came by email from the account admin address on file.',
        source: { kind: 'Account record', title: 'Admins and permissions' },
      },
      {
        text: 'The attached voided cheque matches the routing number for First Interstate Bank, Billings.',
        source: { kind: 'Account record', title: 'Attachment: voided_check.pdf' },
      },
      {
        text: 'Funding changes need two test deposits before the next payroll, which is Friday Dec 5.',
        source: { kind: 'Help center', title: 'Changing your payroll bank account' },
      },
      {
        text: 'Account opened Oct 14, under 60 days ago.',
        source: { kind: 'Account record', title: 'Company profile' },
      },
    ],
    model: 'claude-sonnet-5-5',
    tokensIn: 9840,
    tokensOut: 620,
    agentSeconds: 19,
  },
  {
    id: 'act_8F2C',
    ticket: '#418224',
    channel: 'Chat',
    receivedAt: '2026-12-03T08:44:00-08:00',
    contact: 'Leilani Kahale',
    message:
      'Two of my instructors got paid for 32 hours but the timesheets say 38. Can you rerun their pay for the difference?',
    account: {
      company: 'Kaimana Surf School',
      plan: 'Plus',
      state: 'HI',
      employees: 23,
      flags: [],
    },
    kind: 'payroll_rerun',
    summary: 'Off-cycle payroll for 6 missing hours each, for 2 instructors',
    amount: 312.6,
    confidence: 0.82,
    steps: [
      {
        text: 'Timesheets for K. Akana and J. Pereira show 38 approved hours for Nov 16 to 29.',
        source: { kind: 'Account record', title: 'Time tracking, period 24' },
      },
      {
        text: 'Pay run PR-77402 paid 32 hours each; the last 6 hours were approved after the run was submitted.',
        source: { kind: 'Account record', title: 'Payroll history' },
      },
      {
        text: 'Late-approved hours are paid in an off-cycle run when the customer asks.',
        source: { kind: 'Help center', title: 'Paying hours approved after payroll' },
      },
      { text: 'Gross for 12 hours at $26.05 is $312.60 before taxes.' },
    ],
    model: 'claude-sonnet-5-5',
    tokensIn: 14210,
    tokensOut: 930,
    agentSeconds: 27,
  },
  {
    id: 'act_8F31',
    ticket: '#418230',
    channel: 'Phone transcript',
    receivedAt: '2026-12-03T09:02:00-08:00',
    contact: 'Gordon Webb',
    message:
      'Our 1099 for one contractor shows the wrong TIN. We have not filed yet. Please correct it to the number in the W-9 we just uploaded.',
    account: {
      company: 'Delacroix & Webb CPAs',
      plan: 'Premium',
      state: 'OR',
      employees: 31,
      flags: ['multi_state'],
    },
    kind: 'tax_form_correction',
    summary: 'Correct contractor TIN on 2026 Form 1099-NEC before filing',
    confidence: 0.93,
    steps: [
      {
        text: 'The uploaded W-9 for A. Nwosu shows a TIN that differs from the contractor profile in two digits.',
        source: { kind: 'Account record', title: 'Contractor documents' },
      },
      {
        text: 'The 1099-NEC has not been filed; filing opens Jan 2.',
        source: { kind: 'Account record', title: 'Year-end filings' },
      },
      {
        text: 'Unfiled forms can be corrected in place; filed forms need a corrected return.',
        source: { kind: 'Help center', title: 'Correcting a 1099 before you file' },
      },
    ],
    model: 'claude-sonnet-5-5',
    tokensIn: 8730,
    tokensOut: 540,
    agentSeconds: 16,
  },
];
