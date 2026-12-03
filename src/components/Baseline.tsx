'use client';

import { useMemo } from 'react';
import { baselineByKind } from '@/domain/baseline';
import { sampleWeek, simulate } from '@/domain/history';
import { KIND_LABEL } from '@/domain/labels';
import { hours, money, pct, thousands } from '@/lib/format';
import type { Console } from './useConsole';
import s from './Baseline.module.css';

const WEEK = sampleWeek();

export function Baseline({ console: c }: { console: Console }) {
  const policy = c.state.policy;
  const rows = useMemo(() => baselineByKind(WEEK, policy), [policy]);
  const sim = useMemo(() => simulate(WEEK, policy), [policy]);
  const spend = rows.reduce((n, r) => n + r.modelCost, 0);
  const saved = sim.baselineHours - sim.nowHours;
  const policyLog = c.state.audit.filter((e) => e.actionId === 'policy');

  return (
    <div className={s.wrap}>
      <section className={s.top} aria-label="Week against baseline">
        <p className={s.lead}>
          The last 7 days took <strong>{hours(sim.nowHours)}</strong> of agent and reviewer time. At
          the old handling times, the same {thousands(sim.total)} queries would have taken about{' '}
          <strong>{hours(sim.baselineHours)}</strong>, so the team got back {hours(saved)} for{' '}
          {money(spend)} in model spend.
        </p>
        <p className={s.sub}>
          Baseline is the median handling time per query type measured in the four weeks before Chi
          Nexus went live. Numbers follow the live policy.
        </p>
      </section>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="sr-only">Handling time per query type, before agents and now</caption>
          <thead>
            <tr>
              <th scope="col">Query type</th>
              <th scope="col" className={s.num}>
                This week
              </th>
              <th scope="col" className={s.num}>
                Held for review
              </th>
              <th scope="col" className={s.num}>
                Before agents
              </th>
              <th scope="col" className={s.num}>
                Now
              </th>
              <th scope="col" className={s.barCol}>
                <span className="sr-only">Time now as a share of before</span>
              </th>
              <th scope="col" className={s.num}>
                Model spend
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.kind}>
                <th scope="row">{KIND_LABEL[r.kind]}</th>
                <td className={s.num}>{thousands(r.count)}</td>
                <td className={s.num}>{pct(r.heldShare)}</td>
                <td className={s.num}>{r.beforeMinutes} min</td>
                <td className={s.num}>{r.nowMinutes.toFixed(1)} min</td>
                <td className={s.barCol} aria-hidden="true">
                  <span className={s.track}>
                    <span
                      className={s.now}
                      style={{ width: `${(r.nowMinutes / r.beforeMinutes) * 100}%` }}
                    />
                  </span>
                </td>
                <td className={s.num}>{money(r.modelCost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className={s.log} aria-label="Policy changes">
        <h2 className={s.h2}>Policy changes</h2>
        {policyLog.length ? (
          <ul>
            {policyLog.map((e, i) => (
              <li key={i}>{e.text}</li>
            ))}
          </ul>
        ) : (
          <p className={s.sub}>
            No changes this session. Changes made on the Policy tab are recorded here.
          </p>
        )}
      </section>
    </div>
  );
}
