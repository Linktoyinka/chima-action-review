'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Queue } from './Queue';
import { REVIEWER, useConsole } from './useConsole';
import s from './ConsoleApp.module.css';

// The queue is the first screen; the other tabs load when opened.
const PolicyEditor = dynamic(() => import('./PolicyEditor').then((m) => m.PolicyEditor));
const Baseline = dynamic(() => import('./Baseline').then((m) => m.Baseline));

type Tab = 'queue' | 'policy' | 'baseline';

export function ConsoleApp() {
  const c = useConsole();
  const [tab, setTab] = useState<Tab>('queue');
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'queue', label: 'Review queue', count: c.groups.waiting.length },
    { id: 'policy', label: 'Policy' },
    { id: 'baseline', label: 'Baseline' },
  ];

  return (
    <div className={tab === 'queue' ? `${s.app} ${s.fixed}` : s.app}>
      <header className={s.bar}>
        <div className={s.brand}>
          <a href="https://www.withchima.com/" className={s.logo}>
            Chima
          </a>
          <a href="https://www.withchima.com/chi-nexus" className={s.product}>
            Chi Nexus
          </a>
        </div>
        <div className={s.tabs} role="tablist" aria-label="Console sections">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              className={s.tab}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.count !== undefined && <span className={s.count}>{t.count}</span>}
            </button>
          ))}
        </div>
        <p className={s.user}>
          <span className={s.avatar} aria-hidden="true">
            DK
          </span>
          <span className={s.userName}>{REVIEWER}, Support operations</span>
        </p>
      </header>

      <main>
        <h1 className="sr-only">Chi Nexus action review</h1>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === 'queue' && <Queue console={c} />}
          {tab === 'policy' && <PolicyEditor console={c} />}
          {tab === 'baseline' && <Baseline console={c} />}
        </div>
      </main>

      <footer className={s.footer}>
        Concept by Abdullahi Afolabi. Sample data. Not affiliated with Chima.
      </footer>
    </div>
  );
}
