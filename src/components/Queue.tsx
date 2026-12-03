'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KIND_LABEL } from '@/domain/labels';
import type { AgentAction } from '@/domain/types';
import { clock, money } from '@/lib/format';
import { ActionDetail } from './ActionDetail';
import { Icon } from './Icon';
import type { Console } from './useConsole';
import s from './Queue.module.css';

function Row({
  action,
  selected,
  status,
  onSelect,
}: {
  action: AgentAction;
  selected: boolean;
  status: 'waiting' | 'auto' | 'approved' | 'rejected';
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={s.row}
        aria-current={selected ? 'true' : undefined}
        onClick={onSelect}
        data-status={status}
      >
        <span className={s.rowTop}>
          <span className={s.company}>{action.account.company}</span>
          <time dateTime={action.receivedAt}>{clock(action.receivedAt)}</time>
        </span>
        <span className={s.rowSummary}>{action.summary}</span>
        <span className={s.rowMeta}>
          {KIND_LABEL[action.kind]}
          {action.amount !== undefined && ` · ${money(action.amount)}`}
          {status === 'approved' && (
            <span className={s.ok}>
              <Icon name="check" size={13} /> Approved
            </span>
          )}
          {status === 'rejected' && (
            <span className={s.no}>
              <Icon name="x" size={13} /> Rejected
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

export function Queue({ console: c }: { console: Console }) {
  const { state, send, groups } = c;
  const order = useMemo(
    () => [...groups.waiting, ...groups.ranOnItsOwn, ...groups.decided],
    [groups],
  );
  const [selectedId, setSelectedId] = useState(groups.waiting[0]?.id ?? order[0]!.id);
  const [rejecting, setRejecting] = useState(false);
  const detailRef = useRef<HTMLDivElement>(null);
  const selected = order.find((a) => a.id === selectedId) ?? order[0]!;

  const select = useCallback((id: string, scroll = false) => {
    setSelectedId(id);
    setRejecting(false);
    if (scroll && window.matchMedia?.('(max-width: 900px)').matches) {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // After a decision, move on to the next action that still waits.
  const waitingIds = groups.waiting.map((a) => a.id).join();
  const prevWaiting = useRef(waitingIds);
  useEffect(() => {
    const before = prevWaiting.current.split(',');
    prevWaiting.current = waitingIds;
    if (before.includes(selectedId) && !waitingIds.split(',').includes(selectedId)) {
      const idx = before.indexOf(selectedId);
      const next =
        before.slice(idx + 1).find((id) => waitingIds.includes(id)) ?? groups.waiting[0]?.id;
      if (next) setSelectedId(next);
    }
  }, [waitingIds, selectedId, groups.waiting]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      const i = order.findIndex((a) => a.id === selected.id);
      const key = e.key.toLowerCase();
      if (key === 'j' || key === 'arrowdown') {
        const n = order[Math.min(order.length - 1, i + 1)];
        if (n) select(n.id);
        e.preventDefault();
      } else if (key === 'k' || key === 'arrowup') {
        const p = order[Math.max(0, i - 1)];
        if (p) select(p.id);
        e.preventDefault();
      } else if (key === 'a' && groups.waiting.some((a) => a.id === selected.id)) {
        send({
          type: 'approve',
          id: selected.id,
          amount: selected.amount,
          originalAmount: selected.amount,
        });
      } else if (key === 'r' && groups.waiting.some((a) => a.id === selected.id)) {
        setRejecting(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, selected, groups.waiting, send, select]);

  const status = (a: AgentAction) => {
    const d = state.decisions[a.id];
    if (d) return d.status;
    return groups.waiting.includes(a) ? 'waiting' : 'auto';
  };

  const section = (title: string, list: AgentAction[], empty: string) => (
    <section className={s.group} aria-label={title}>
      <h2 className={s.groupTitle}>
        {title} <span>{list.length}</span>
      </h2>
      {list.length ? (
        <ul className={s.list}>
          {list.map((a) => (
            <Row
              key={a.id}
              action={a}
              selected={a.id === selected.id}
              status={status(a)}
              onSelect={() => select(a.id, true)}
            />
          ))}
        </ul>
      ) : (
        <p className={s.empty}>{empty}</p>
      )}
    </section>
  );

  return (
    <div className={s.queue}>
      <nav className={s.side} aria-label="Agent actions">
        {section(
          'Waiting for review',
          groups.waiting,
          'Nothing is waiting. The agents are clear to act.',
        )}
        {section('Decided today', groups.decided, 'Your approvals and rejections show here.')}
        {section(
          'Ran on their own',
          groups.ranOnItsOwn,
          'Every action is held by the current policy.',
        )}
        <p className={s.keys}>
          <kbd>J</kbd> <kbd>K</kbd> move, <kbd>A</kbd> approve, <kbd>R</kbd> reject
        </p>
      </nav>
      <div className={s.main} ref={detailRef}>
        <ActionDetail
          key={selected.id}
          action={selected}
          policy={state.policy}
          decision={state.decisions[selected.id]}
          audit={state.audit}
          send={send}
          rejecting={rejecting}
          setRejecting={setRejecting}
        />
      </div>
    </div>
  );
}
