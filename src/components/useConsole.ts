'use client';

import { useCallback, useMemo, useReducer } from 'react';
import { DEFAULT_POLICY, holdReasons } from '@/domain/policy';
import { reviewReducer, type ReviewEvent, type ReviewState } from '@/domain/review';
import { MORE_ACTIONS } from '@/domain/seed-more';
import { SEED_ACTIONS } from '@/domain/seed';
import type { AgentAction } from '@/domain/types';

export const REVIEWER = 'Dana Kim';
export const ACTIONS: AgentAction[] = [...SEED_ACTIONS, ...MORE_ACTIONS];

const INITIAL: ReviewState = { policy: DEFAULT_POLICY, decisions: {}, audit: [] };

type Distribute<T> = T extends unknown ? Omit<T, 'by' | 'at'> : never;
export type ConsoleEvent = Distribute<ReviewEvent>;

export function useConsole(initial: ReviewState = INITIAL) {
  const [state, dispatch] = useReducer(reviewReducer, initial);

  const send = useCallback(
    (e: ConsoleEvent) =>
      dispatch({ ...e, by: REVIEWER, at: new Date().toISOString() } as ReviewEvent),
    [],
  );

  const groups = useMemo(() => {
    const waiting: AgentAction[] = [];
    const ranOnItsOwn: AgentAction[] = [];
    const decided: AgentAction[] = [];
    for (const a of ACTIONS) {
      if (state.decisions[a.id]) decided.push(a);
      else if (holdReasons(a, state.policy).length) waiting.push(a);
      else ranOnItsOwn.push(a);
    }
    return { waiting, ranOnItsOwn, decided };
  }, [state.decisions, state.policy]);

  return { state, send, groups };
}

export type Console = ReturnType<typeof useConsole>;
