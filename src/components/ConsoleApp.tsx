'use client';

import { useState } from 'react';
import { Baseline } from './Baseline';
import { PolicyEditor } from './PolicyEditor';
import { Queue } from './Queue';
import { REVIEWER, useConsole } from './useConsole';
import s from './ConsoleApp.module.css';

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
    <div className={s.app}>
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

      <main id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <h1 className="sr-only">Chi Nexus action review</h1>
        {tab === 'queue' && <Queue console={c} />}
        {tab === 'policy' && <PolicyEditor console={c} />}
        {tab === 'baseline' && <Baseline console={c} />}
      </main>

      <footer className={s.footer}>
        Concept by Abdullahi Afolabi. Sample data. Not affiliated with Chima.
      </footer>
    </div>
  );
}
