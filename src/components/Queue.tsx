'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KIND_LABEL } from '@/domain/labels';
import type { AgentAction } from '@/domain/types';
import { clock, money } from '@/lib/format';
import { ActionDetail } from './ActionDetail';
import { Icon, type IconName } from './Icon';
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
  // On small screens the list and the detail take turns filling the screen.
  const [view, setView] = useState<'list' | 'detail'>('list');
  const listScroll = useRef(0);
  const backRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const selected = order.find((a) => a.id === selectedId) ?? order[0]!;

  const select = useCallback((id: string, open = false) => {
    setSelectedId(id);
    setRejecting(false);
    if (open && window.matchMedia?.('(max-width: 900px)').matches) {
      listScroll.current = window.scrollY;
      setView('detail');
      window.scrollTo(0, 0);
      requestAnimationFrame(() => backRef.current?.focus({ preventScroll: true }));
    }
  }, []);

  // A different action always opens at its top: the detail panel on desktop, the page on a phone.
  const shownId = selected.id;
  const firstShown = useRef(shownId);
  useEffect(() => {
    if (shownId === firstShown.current) return;
    firstShown.current = '';
    mainRef.current?.scrollTo?.({ top: 0 });
    if (window.matchMedia?.('(max-width: 900px)').matches) window.scrollTo?.(0, 0);
  }, [shownId]);

  const backToList = () => {
    setView('list');
    requestAnimationFrame(() => {
      window.scrollTo(0, listScroll.current);
      document.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true });
    });
  };

  // After a decision the reviewer stays on the action; moving on is their click.
  const nextWaiting = useMemo(() => {
    const ids = order.map((a) => a.id);
    const here = ids.indexOf(selectedId);
    const after = groups.waiting.find((a) => ids.indexOf(a.id) > here);
    return after ?? groups.waiting.find((a) => a.id !== selectedId);
  }, [order, groups.waiting, selectedId]);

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

  const section = (
    title: string,
    tone: 'waiting' | 'decided' | 'auto',
    icon: IconName,
    list: AgentAction[],
    empty: string,
  ) => (
    <section className={s.group} data-tone={tone} aria-label={title}>
      <h2 className={s.groupTitle}>
        <span className={s.groupName}>
          <Icon name={icon} size={15} />
          {title}
        </span>
        <span className={s.groupCount}>{list.length}</span>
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
    <div className={s.queue} data-view={view}>
      <nav className={s.side} aria-label="Agent actions">
        {section(
          'Waiting for review',
          'waiting',
          'hold',
          groups.waiting,
          'Nothing is waiting. The agents are clear to act.',
        )}
        {section(
          'Decided today',
          'decided',
          'check',
          groups.decided,
          'Your approvals and rejections show here.',
        )}
        {section(
          'Ran on their own',
          'auto',
          'bolt',
          groups.ranOnItsOwn,
          'Every action is held by the current policy.',
        )}
        <p className={s.keys}>
          <kbd>J</kbd> <kbd>K</kbd> move, <kbd>A</kbd> approve, <kbd>R</kbd> reject
        </p>
      </nav>
      <div className={s.main} ref={mainRef}>
        <button type="button" className={s.back} ref={backRef} onClick={backToList}>
          <Icon name="back" />
          All actions
          <span className={s.backCount}>{groups.waiting.length} waiting</span>
        </button>
        <ActionDetail
          key={selected.id}
          action={selected}
          policy={state.policy}
          decision={state.decisions[selected.id]}
          audit={state.audit}
          send={send}
          rejecting={rejecting}
          setRejecting={setRejecting}
          next={
            nextWaiting
              ? { label: nextWaiting.account.company, open: () => select(nextWaiting.id) }
              : undefined
          }
        />
      </div>
    </div>
  );
}
