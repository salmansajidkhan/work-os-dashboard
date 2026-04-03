import { useState, useEffect, useCallback, useRef } from 'react';

const KNOWN_TAGS = ['#macp', '#anti-cheat', '#woa', '#sac', '#mvi', '#career', '#macp2.0'];

const TAG_VAR = {
  '#macp':       { color: 'var(--tag-macp)',       bg: 'var(--tag-macp-bg)' },
  '#anti-cheat': { color: 'var(--tag-anti-cheat)', bg: 'var(--tag-anti-cheat-bg)' },
  '#woa':        { color: 'var(--tag-woa)',         bg: 'var(--tag-woa-bg)' },
  '#sac':        { color: 'var(--tag-sac)',         bg: 'var(--tag-sac-bg)' },
  '#mvi':        { color: 'var(--tag-mvi)',         bg: 'var(--tag-mvi-bg)' },
  '#career':     { color: 'var(--tag-career)',      bg: 'var(--tag-career-bg)' },
  '#macp2.0':    { color: 'var(--tag-macp2)',       bg: 'var(--tag-macp2-bg)' },
};

const STATUS_VALUES = {
  started: '🚀 Started',
  waiting: '⏳ Waiting on others',
  hold:    '⏸️ Hold',
  done:    '✅ Done',
  clear:   '',
};

const STATUS_ICONS = {
  started:     '🚀',
  waiting:     '⏳',
  hold:        '⏸️',
  done:        '✅',
  'not-started': '⭕',
};

const COLUMNS = [
  { key: 'not-started', label: 'Not Started' },
  { key: 'started',     label: 'Started' },
  { key: 'waiting',     label: 'Waiting' },
  { key: 'hold',        label: 'Hold' },
  { key: 'done',        label: 'Done' },
];

function detectStatus(raw) {
  if (!raw) return 'not-started';
  if (raw.includes('Started') || raw.includes('🚀')) return 'started';
  if (raw.includes('Waiting') || raw.includes('⏳')) return 'waiting';
  if (raw.includes('Hold') || raw.includes('⏸')) return 'hold';
  if (raw.includes('Done') || raw.includes('✅')) return 'done';
  return 'not-started';
}

function parseTag(task) {
  const found = KNOWN_TAGS.find(t => task.tag?.toLowerCase() === t || task.task?.toLowerCase().includes(t));
  return found || task.tag || '';
}

function TaskCard({ task, api, toast, expanded, onToggle }) {
  const [editName, setEditName] = useState(task.task);
  const [note, setNote] = useState(task.note || '');
  const noteTimer = useRef(null);
  const tag = parseTag(task);
  const tagStyle = TAG_VAR[tag];

  useEffect(() => { setNote(task.note || ''); }, [task.note]);
  useEffect(() => { setEditName(task.task); }, [task.task]);

  const handleNoteChange = (e) => {
    const val = e.target.value;
    setNote(val);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => {
      api.updateNote(task.task, val);
    }, 800);
  };

  useEffect(() => () => clearTimeout(noteTimer.current), []);

  const handleStatus = async (statusKey) => {
    try {
      await api.updateStatus(task.task, STATUS_VALUES[statusKey]);
      toast(`${STATUS_ICONS[statusKey]} Status updated`);
    } catch { toast('Failed to update status'); }
  };

  const handleTag = async (newTag) => {
    try {
      await api.updateTag(task.task, newTag);
      toast(`Tag set to ${newTag}`);
    } catch { toast('Failed to update tag'); }
  };

  const handleRename = async () => {
    if (editName && editName !== task.task) {
      try {
        await api.renameTask(task.task, editName);
        toast('Renamed');
      } catch { toast('Rename failed'); }
    }
  };

  const handleDelete = async () => {
    try {
      await api.deleteTask(task.task, task.source || 'active');
      toast('🗑️ Deleted');
    } catch { toast('Delete failed'); }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') onToggle(null);
  };

  return (
    <div
      className={`card card-interactive slide-up`}
      onClick={() => onToggle(expanded ? null : task.task)}
      onKeyDown={onKeyDown}
      tabIndex={0}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <span style={{ fontSize: '0.75rem', opacity: 0.5 }}>
          {STATUS_ICONS[detectStatus(task.status)] || ''}
        </span>
        <span className="body" style={{ flex: 1, fontSize: '0.82rem' }}>{task.task}</span>
        {tag && tagStyle && (
          <span className="tag" style={{ color: tagStyle.color, background: tagStyle.bg }}>
            {tag}
          </span>
        )}
      </div>

      {expanded && (
        <div
          className="slide-up"
          onClick={(e) => e.stopPropagation()}
          style={{ marginTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
        >
          {/* Status buttons */}
          <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
            {Object.entries(STATUS_ICONS).filter(([k]) => k !== 'not-started').map(([key, icon]) => (
              <button
                key={key}
                className={`btn btn-sm${detectStatus(task.status) === key ? ' btn-primary' : ''}`}
                onClick={() => handleStatus(key)}
              >
                {icon}
              </button>
            ))}
            <button className="btn btn-sm" onClick={() => handleStatus('clear')}>Clear</button>
          </div>

          {/* Tag picker */}
          <div>
            <div className="input-label">Tag</div>
            <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
              {KNOWN_TAGS.map(t => {
                const s = TAG_VAR[t];
                return (
                  <button
                    key={t}
                    className={`pill${tag === t ? ' active' : ''}`}
                    style={tag !== t && s ? { borderColor: s.color + '44', color: s.color } : undefined}
                    onClick={() => handleTag(t)}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <div className="input-label">Notes</div>
            <textarea
              className="input"
              value={note}
              onChange={handleNoteChange}
              placeholder="Add a note…"
              rows={2}
            />
          </div>

          {/* Rename */}
          <div>
            <div className="input-label">Rename</div>
            <div style={{ display: 'flex', gap: '0.3rem' }}>
              <input
                className="input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRename()}
              />
              <button className="btn btn-sm" onClick={handleRename}>Save</button>
            </div>
          </div>

          {/* Delete */}
          <button className="btn btn-danger btn-sm" onClick={handleDelete}>
            🗑️ Delete task
          </button>
        </div>
      )}
    </div>
  );
}

function NewTaskForm({ api, toast, onClose }) {
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [note, setNote] = useState('');

  const handleSubmit = async () => {
    if (!name.trim()) return;
    try {
      await api.addTask(name.trim(), tag, 'active', note);
      toast('✅ Task added');
      onClose();
    } catch { toast('Failed to add task'); }
  };

  return (
    <div className="card slide-up" style={{ marginBottom: '0.75rem' }}>
      <div className="input-label">New Task</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <input
          className="input"
          placeholder="Task name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
            if (e.key === 'Escape') onClose();
          }}
          autoFocus
        />
        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
          {KNOWN_TAGS.map(t => (
            <button
              key={t}
              className={`pill${tag === t ? ' active' : ''}`}
              onClick={() => setTag(tag === t ? '' : t)}
            >
              {t}
            </button>
          ))}
        </div>
        <textarea
          className="input"
          placeholder="Notes (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
        />
        <div style={{ display: 'flex', gap: '0.3rem' }}>
          <button className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={!name.trim()}>
            Add
          </button>
          <button className="btn btn-sm" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default function TasksPage({ api, toast }) {
  const [expanded, setExpanded] = useState(null);
  const [filter, setFilter] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [backlogOpen, setBacklogOpen] = useState(false);

  const activeTasks = api.tasks.active || [];
  const backlogTasks = api.tasks.backlog || [];
  const notes = api.tasks.notes || {};

  const enriched = activeTasks.map(t => ({
    ...t,
    note: notes[t.name] || t.note || '',
    statusKey: detectStatus(t.status),
  }));

  const filtered = filter
    ? enriched.filter(t => parseTag(t) === filter)
    : enriched;

  const grouped = {};
  COLUMNS.forEach(c => { grouped[c.key] = []; });
  filtered.forEach(t => {
    const col = grouped[t.statusKey];
    if (col) col.push(t);
  });

  const activeTags = [...new Set(enriched.map(t => parseTag(t)).filter(Boolean))];

  /* Backlog grouped by workstream */
  const backlogGrouped = {};
  backlogTasks.forEach(t => {
    const ws = t.workstream || 'Ungrouped';
    if (!backlogGrouped[ws]) backlogGrouped[ws] = [];
    backlogGrouped[ws].push(t);
  });

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setExpanded(null);
        setShowNew(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <h1 className="h1">📋 Tasks</h1>
        <button className="btn btn-primary btn-sm" onClick={() => setShowNew(!showNew)}>
          + New task
        </button>
      </div>

      {/* Tag filter pills */}
      {activeTags.length > 0 && (
        <div style={{ display: 'flex', gap: '0.3rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <button
            className={`pill${!filter ? ' active' : ''}`}
            onClick={() => setFilter('')}
          >
            All
          </button>
          {activeTags.map(t => {
            const s = TAG_VAR[t];
            return (
              <button
                key={t}
                className={`pill${filter === t ? ' active' : ''}`}
                style={filter !== t && s ? { borderColor: s.color + '44', color: s.color } : undefined}
                onClick={() => setFilter(filter === t ? '' : t)}
              >
                {t}
              </button>
            );
          })}
        </div>
      )}

      {showNew && (
        <NewTaskForm api={api} toast={toast} onClose={() => setShowNew(false)} />
      )}

      {/* Kanban board */}
      <div className="kanban">
        {COLUMNS.map(col => {
          const cards = grouped[col.key] || [];
          return (
            <div className="kanban-col" key={col.key} data-status={col.key}>
              <div className="kanban-col-header">
                <span className="kanban-col-title">
                  {col.label}
                </span>
                <span className="section-count">{cards.length}</span>
              </div>
              <div className="kanban-cards">
                {cards.map(t => (
                  <TaskCard
                    key={t.name}
                    task={t}
                    api={api}
                    toast={toast}
                    expanded={expanded === t.name}
                    onToggle={setExpanded}
                  />
                ))}
                {cards.length === 0 && (
                  <div className="empty-state" style={{ padding: '1rem 0.5rem' }}>
                    <span className="caption">No tasks</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Backlog */}
      {backlogTasks.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <button
            className="section-header"
            onClick={() => setBacklogOpen(!backlogOpen)}
            style={{ cursor: 'pointer', width: '100%', background: 'none', border: 'none', borderBottom: '1px solid var(--border)' }}
          >
            <span>{backlogOpen ? '▾' : '▸'} Backlog</span>
            <span className="section-count">{backlogTasks.length}</span>
          </button>

          {backlogOpen && (
            <div className="slide-up" style={{ marginTop: '0.5rem' }}>
              {Object.entries(backlogGrouped).map(([ws, items]) => (
                <div key={ws} style={{ marginBottom: '0.75rem' }}>
                  <div className="h3" style={{ marginBottom: '0.35rem' }}>{ws}</div>
                  <div className="card-group">
                    {items.map(t => (
                      <TaskCard
                        key={t.name}
                        task={{ ...t, note: notes[t.name] || t.note || '', source: 'backlog' }}
                        api={api}
                        toast={toast}
                        expanded={expanded === t.name}
                        onToggle={setExpanded}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

