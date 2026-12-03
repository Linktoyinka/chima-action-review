'use client';

import { useId, useMemo, useState } from 'react';
import { DAYS, sampleWeek, simulate } from '@/domain/history';
import { FLAG_LABEL, KIND_LABEL } from '@/domain/labels';
import { DEFAULT_POLICY, isHeld } from '@/domain/policy';
import type { AccountFlag, ActionKind, Policy } from '@/domain/types';
import { hours, money, pct, thousands } from '@/lib/format';
import { ACTIONS, type Console } from './useConsole';
import s from './PolicyEditor.module.css';

const WEEK = sampleWeek();

export function describeChange(from: Policy, to: Policy): string {
  const parts: string[] = [];
  if (from.refundAutoLimit !== to.refundAutoLimit)
    parts.push(`refund limit ${money(from.refundAutoLimit)} to ${money(to.refundAutoLimit)}`);
  if (from.minConfidence !== to.minConfidence)
    parts.push(`confidence floor ${pct(from.minConfidence)} to ${pct(to.minConfidence)}`);
  for (const k of Object.keys(KIND_LABEL) as ActionKind[]) {
    const a = from.alwaysReview.includes(k);
    const b = to.alwaysReview.includes(k);
    if (a !== b)
      parts.push(
        `${KIND_LABEL[k].toLowerCase()} ${b ? 'always reviewed' : 'no longer always reviewed'}`,
      );
  }
  for (const f of Object.keys(FLAG_LABEL) as AccountFlag[]) {
    const a = from.holdFlags.includes(f);
    const b = to.holdFlags.includes(f);
    if (a !== b) parts.push(`${b ? 'hold' : 'stop holding'} on "${FLAG_LABEL[f].toLowerCase()}"`);
  }
  return parts.join('; ');
}

const toggle = <T,>(list: T[], v: T) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

function WeekChart({ byDay, max }: { byDay: { auto: number; held: number }[]; max: number }) {
  const w = 560;
  const h = 180;
  const bw = 44;
  const gap = (w - bw * byDay.length) / (byDay.length - 1);
  return (
    <svg
      viewBox={`0 0 ${w} ${h + 28}`}
      className={s.chart}
      role="img"
      aria-labelledby="week-chart-title"
    >
      <title id="week-chart-title">
        {byDay.map((d, i) => `${DAYS[i]}: ${d.held} held, ${d.auto} ran on their own`).join('. ')}
      </title>
      {byDay.map((d, i) => {
        const x = i * (bw + gap);
        const ha = (d.auto / max) * h;
        const hh = (d.held / max) * h;
        return (
          <g key={i}>
            <rect x={x} y={h - ha - hh} width={bw} height={hh} rx={2} fill="var(--amber)" />
            <rect x={x} y={h - ha} width={bw} height={ha} rx={2} fill="#fff" opacity={0.85} />
            <text x={x + bw / 2} y={h + 18} textAnchor="middle" fill="var(--faint)" fontSize={11}>
              {DAYS[i]!.split(' ')[0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function PolicyEditor({ console: c }: { console: Console }) {
  const { state, send } = c;
  const [draft, setDraft] = useState<Policy>(state.policy);
  const limitId = useId();
  const confId = useId();

  const now = useMemo(() => simulate(WEEK, state.policy), [state.policy]);
  const next = useMemo(() => simulate(WEEK, draft), [draft]);
  const max = Math.max(
    ...WEEK.reduce((acc, a) => ((acc[a.day] = (acc[a.day] ?? 0) + 1), acc), [] as number[]),
  );
  const change = describeChange(state.policy, draft);
  const heldDelta = next.held - now.held;
  const queueFlips = ACTIONS.filter(
    (a) => !state.decisions[a.id] && isHeld(a, state.policy) !== isHeld(a, draft),
  ).length;
  const reviewerHours = (next.held * 2.5) / 60;

  return (
    <div className={s.wrap}>
      <form className={s.controls} onSubmit={(e) => e.preventDefault()} aria-label="Hold rules">
        <h2 className={s.h2}>When an agent must wait for a person</h2>

        <div className={s.field}>
          <label htmlFor={limitId}>Refunds above</label>
          <div className={s.sliderRow}>
            <input
              id={limitId}
              type="range"
              min={0}
              max={1000}
              step={25}
              value={draft.refundAutoLimit}
              onChange={(e) => setDraft({ ...draft, refundAutoLimit: Number(e.target.value) })}
            />
            <output htmlFor={limitId}>{money(draft.refundAutoLimit)}</output>
          </div>
        </div>

        <div className={s.field}>
          <label htmlFor={confId}>Agent confidence below</label>
          <div className={s.sliderRow}>
            <input
              id={confId}
              type="range"
              min={0.5}
              max={0.99}
              step={0.01}
              value={draft.minConfidence}
              onChange={(e) => setDraft({ ...draft, minConfidence: Number(e.target.value) })}
            />
            <output htmlFor={confId}>{pct(draft.minConfidence)}</output>
          </div>
        </div>

        <fieldset className={s.set}>
          <legend>Always review these actions</legend>
          {(Object.keys(KIND_LABEL) as ActionKind[]).map((k) => (
            <label key={k} className={s.check}>
              <input
                type="checkbox"
                checked={draft.alwaysReview.includes(k)}
                onChange={() => setDraft({ ...draft, alwaysReview: toggle(draft.alwaysReview, k) })}
              />
              {KIND_LABEL[k]}
            </label>
          ))}
        </fieldset>

        <fieldset className={s.set}>
          <legend>Hold any action on accounts with</legend>
          {(Object.keys(FLAG_LABEL) as AccountFlag[]).map((f) => (
            <label key={f} className={s.check}>
              <input
                type="checkbox"
                checked={draft.holdFlags.includes(f)}
                onChange={() => setDraft({ ...draft, holdFlags: toggle(draft.holdFlags, f) })}
              />
              {FLAG_LABEL[f]}
            </label>
          ))}
        </fieldset>

        <div className={s.buttons}>
          <button
            type="button"
            className={s.primary}
            disabled={!change}
            onClick={() => send({ type: 'policy', policy: draft, change })}
          >
            Apply to live agents
          </button>
          <button
            type="button"
            className={s.ghost}
            disabled={!change}
            onClick={() => setDraft(state.policy)}
          >
            Discard changes
          </button>
          <button type="button" className={s.link} onClick={() => setDraft(DEFAULT_POLICY)}>
            Reset to default
          </button>
        </div>
      </form>

      <section className={s.result} aria-live="polite" aria-label="Effect on the last 7 days">
        <p className={s.lead}>
          Over the last 7 days, this policy would hold <strong>{thousands(next.held)}</strong> of{' '}
          {thousands(next.total)} agent actions for review ({pct(next.held / next.total)}) and let{' '}
          <strong>{thousands(next.auto)}</strong> run on their own.
        </p>
        {change ? (
          <p className={s.delta}>
            {heldDelta === 0
              ? 'Same number held as the live policy.'
              : `${heldDelta > 0 ? `${thousands(heldDelta)} more` : `${thousands(-heldDelta)} fewer`} held than the live policy.`}{' '}
            {queueFlips > 0 &&
              `${queueFlips} action${queueFlips > 1 ? 's' : ''} in today's queue would change lanes.`}
          </p>
        ) : (
          <p className={s.delta}>This is the live policy.</p>
        )}

        <WeekChart byDay={next.byDay} max={max} />
        <p className={s.legend}>
          <span className={s.keyAuto} aria-hidden="true" /> Ran on their own
          <span className={s.keyHeld} aria-hidden="true" /> Held for review
        </p>

        <dl className={s.numbers}>
          <div>
            <dt>Reviewer time</dt>
            <dd>{hours(reviewerHours)}</dd>
            <dd className={s.sub}>at 2.5 min per held action</dd>
          </div>
          <div>
            <dt>Handling time</dt>
            <dd>{hours(next.nowHours)}</dd>
            <dd className={s.sub}>vs {hours(next.baselineHours)} before agents</dd>
          </div>
        </dl>

        <h3 className={s.h3}>What holds them</h3>
        <ul className={s.rules}>
          {(
            [
              ['kind', 'Action type always reviewed'],
              ['refund_limit', 'Refund over the limit'],
              ['confidence', 'Confidence under the floor'],
              ['flag', 'Account flag'],
            ] as const
          ).map(([rule, label]) => (
            <li key={rule}>
              <span>{label}</span>
              <span className={s.bar} aria-hidden="true">
                <span style={{ width: `${(next.byRule[rule] / next.total) * 100}%` }} />
              </span>
              <span className={s.num}>{thousands(next.byRule[rule])}</span>
            </li>
          ))}
        </ul>
        <p className={s.note}>One action can match more than one rule.</p>
      </section>
    </div>
  );
}
