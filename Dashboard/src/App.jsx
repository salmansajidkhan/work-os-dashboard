import { useState, useEffect, useCallback } from 'react';
import { useApi, useToast } from './hooks/useApi';
import TasksPage from './components/TasksPage';
import PrepPage from './components/PrepPage';
import PartnersPage from './components/PartnersPage';
import SearchPage from './components/SearchPage';

const NAV = [
  { id: 'tasks',    icon: '📋', label: 'Tasks' },
  { id: 'prep',     icon: '☀️', label: 'Prep My Day' },
  { id: 'partners', icon: '🤝', label: 'Partners' },
  { id: 'search',   icon: '🔎', label: 'Find' },
];

const PAGES = {
  tasks:    TasksPage,
  prep:     PrepPage,
  partners: PartnersPage,
  search:   SearchPage,
};

export default function App() {
  const [tab, setTab] = useState('tasks');
  const api = useApi();
  const { message, toast } = useToast();

  const ActivePage = PAGES[tab];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') document.activeElement?.blur();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="sidebar-brand">
          <span>⚡</span> Work OS
        </div>

        <div className="sidebar-section">Pages</div>
        {NAV.map(({ id, icon, label }) => (
          <button
            key={id}
            className={`sidebar-item${tab === id ? ' active' : ''}`}
            onClick={() => setTab(id)}
          >
            <span className="icon">{icon}</span>
            {label}
            {id === 'tasks' && api.tasks.active?.length > 0 && (
              <span className="sidebar-badge">{api.tasks.active.length}</span>
            )}
          </button>
        ))}

        <div className="sidebar-spacer" />

        <div className="sidebar-footer">
          <span
            className="sidebar-dot"
            style={api.connected ? undefined : { background: 'var(--red)' }}
          />
          {api.connected ? 'Live' : 'Offline'}
        </div>
      </nav>

      <main className="main">
        <div className="page-content fade-in" key={tab}>
          <ActivePage api={api} toast={toast} />
        </div>
      </main>

      <div className={`toast${message ? ' show' : ''}`}>{message}</div>
    </div>
  );
}
