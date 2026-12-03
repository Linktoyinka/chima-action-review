'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { BASELINE_MINUTES, KIND_LABEL } from '@/domain/labels';
import { holdReasons, runCost } from '@/domain/policy';
import type { AuditEntry } from '@/domain/review';
import type { AgentAction, Decision, Policy } from '@/domain/types';
import { cents, clock, money, pct, thousands } from '@/lib/format';
import { Icon, SOURCE_ICON } from './Icon';
import type { ConsoleEvent } from './useConsole';
import s from './ActionDetail.module.css';

export const REJECT_REASONS = [
  'Confirm with the customer first',
  'Amount is wrong',
  'Policy does not allow this',
  'Send to a payroll specialist',
];

interface Props {
  action: AgentAction;
  policy: Policy;
  decision?: Decision;
  audit: AuditEntry[];
  send: (e: ConsoleEvent) => void;
  rejecting: boolean;
  setRejecting: (v: boolean) => void;
  /** The next action still waiting, offered after a decision instead of jumping to it. */
  next?: { label: string; open: () => void };
}

export function ActionDetail({
  action,
  policy,
  decision,
  audit,
  send,
  rejecting,
  setRejecting,
  next,
}: Props) {
  // Keep focus on the outcome after a decision, so a second key press cannot act on another action.
  const outcomeRef = useRef<HTMLParagraphElement>(null);
  const decidedAt = decision?.at;
  const openedWith = useRef(decidedAt);
  useEffect(() => {
    if (decidedAt && decidedAt !== openedWith.current) outcomeRef.current?.focus();
  }, [decidedAt]);
  const reasons = holdReasons(action, policy);
  const editable = action.amount !== undefined;
  const [amount, setAmount] = useState(action.amount?.toFixed(2) ?? '');
  const [reason, setReason] = useState(REJECT_REASONS[0]!);
  const [note, setNote] = useState('');
  const amountId = useId();
  const reasonId = useId();
  const noteId = useId();

  useEffect(() => {
    setAmount(action.amount?.toFixed(2) ?? '');
    setNote('');
    setReason(REJECT_REASONS[0]!);
  }, [action.id, action.amount]);

  const parsed = Number(amount);
  const amountOk =
    !editable || (Number.isFinite(parsed) && parsed > 0 && parsed <= (action.amount ?? 0) * 2);
  const baseline = BASELINE_MINUTES[action.kind];
  const cost = runCost(action);
  const mine = audit.filter((e) => e.actionId === action.id);

  const approve = () =>
    amountOk &&
    send({
      type: 'approve',
      id: action.id,
      amount: editable ? Math.round(parsed * 100) / 100 : undefined,
      originalAmount: action.amount,
    });

  const reject = () =>
    send({
      type: 'reject',
      id: action.id,
      reason: note.trim() ? `${reason}. ${note.trim()}` : reason,
    });

  return (
    <article className={s.detail} aria-labelledby={`${action.id}-title`}>
      <header className={s.head}>
        <p className={s.meta}>
          <span>{action.ticket}</span>
          <span>{action.channel}</span>
          <span>{clock(action.receivedAt)}</span>
          <span>
            {action.account.company}, {action.account.state}
          </span>
          <span>
            {action.account.plan} plan, {action.account.employees} people
          </span>
        </p>
        <h2 id={`${action.id}-title`} className={s.title}>
          {action.summary}
        </h2>
        <p className={s.kind}>
          {KIND_LABEL[action.kind]}
          {action.amount !== undefined && <> &middot; {money(action.amount)}</>}
        </p>
      </header>

      <blockquote className={s.quote}>
        <p>{action.message}</p>
        <footer>{action.contact}</footer>
      </blockquote>

      {!decision && reasons.length > 0 && (
        <section className={s.why} aria-label="Why this action is waiting">
          <h3>
            <Icon name="hold" /> Held by policy
          </h3>
          <ul>
            {reasons.map((r) => (
              <li key={r.text}>{r.text}</li>
            ))}
          </ul>
        </section>
      )}

      {!decision && reasons.length === 0 && (
        <section className={s.auto} aria-label="Ran without review">
          <h3>
            <Icon name="bolt" /> Ran on its own
          </h3>
          <p>No rule in the current policy holds this action, so the agent completed it.</p>
        </section>
      )}

      <section className={s.block}>
        <h3 className={s.h3}>How the agent got here</h3>
        <ol className={s.steps}>
          {action.steps.map((step, i) => (
            <li key={i}>
              <p>{step.text}</p>
              {step.source && (
                <p className={s.source}>
                  <Icon name={SOURCE_ICON[step.source.kind]} size={14} />
                  {step.source.kind}: {step.source.title}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className={s.block}>
        <h3 className={s.h3}>This run</h3>
        <dl className={s.run}>
          <div>
            <dt>Agent time</dt>
            <dd>
              {action.agentSeconds} s <span>vs {baseline} min median before agents</span>
            </dd>
          </div>
          <div>
            <dt>Model cost</dt>
            <dd>
              {cents(cost)}{' '}
              <span>
                {action.model}, {thousands(action.tokensIn)} in, {thousands(action.tokensOut)} out
              </span>
            </dd>
          </div>
          <div>
            <dt>Confidence</dt>
            <dd>
              {pct(action.confidence)} <span>policy floor {pct(policy.minConfidence)}</span>
            </dd>
          </div>
        </dl>
      </section>

      {decision ? (
        <section className={s.decided} aria-live="polite">
          <p ref={outcomeRef} tabIndex={-1} className={s.outcome}>
            <Icon name={decision.status === 'approved' ? 'check' : 'x'} />
            {decision.status === 'approved'
              ? `Approved by ${decision.by} at ${clock(decision.at)}${decision.amount !== undefined ? `, ${money(decision.amount)}` : ''}`
              : `Rejected by ${decision.by} at ${clock(decision.at)}: ${decision.reason}`}
          </p>
          <button
            type="button"
            className={s.ghost}
            onClick={() => send({ type: 'undo', id: action.id })}
          >
            <Icon name="undo" /> Undo
          </button>
          {next && (
            <button type="button" className={s.nextBtn} onClick={next.open}>
              Next waiting: {next.label} <Icon name="chevron" />
            </button>
          )}
        </section>
      ) : reasons.length > 0 ? (
        <section className={s.decide} aria-label="Decision">
          {editable && (
            <div className={s.field}>
              <label htmlFor={amountId}>
                Amount to {action.kind === 'refund' ? 'refund' : 'pay'}
              </label>
              <div className={s.money}>
                <span aria-hidden="true">$</span>
                <input
                  id={amountId}
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  aria-invalid={!amountOk}
                  aria-describedby={`${amountId}-hint`}
                />
              </div>
              <p id={`${amountId}-hint`} className={amountOk ? s.hint : s.error}>
                {amountOk
                  ? `Agent proposed ${money(action.amount!)}`
                  : 'Enter an amount above $0 and no more than double the proposal'}
              </p>
            </div>
          )}

          {rejecting ? (
            <div className={s.rejectForm}>
              <div className={s.field}>
                <label htmlFor={reasonId}>Reason</label>
                <select id={reasonId} value={reason} onChange={(e) => setReason(e.target.value)}>
                  {REJECT_REASONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className={s.field}>
                <label htmlFor={noteId}>Note for the agent and the team (optional)</label>
                <textarea
                  id={noteId}
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <div className={s.buttons}>
                <button type="button" className={s.danger} onClick={reject}>
                  <Icon name="x" /> Reject action
                </button>
                <button type="button" className={s.ghost} onClick={() => setRejecting(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className={s.buttons}>
              <button type="button" className={s.primary} onClick={approve} disabled={!amountOk}>
                <Icon name="check" /> Approve and run <kbd>A</kbd>
              </button>
              <button type="button" className={s.ghost} onClick={() => setRejecting(true)}>
                Reject <kbd>R</kbd>
              </button>
            </div>
          )}
        </section>
      ) : null}

      {mine.length > 0 && (
        <section className={s.block}>
          <h3 className={s.h3}>Audit log</h3>
          <ul className={s.audit}>
            {mine.map((e, i) => (
              <li key={i}>
                <time dateTime={e.at}>{clock(e.at)}</time> {e.text}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
