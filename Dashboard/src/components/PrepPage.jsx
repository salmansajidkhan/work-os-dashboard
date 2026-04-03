import { useEffect } from 'react';

function CheckItem({ label, checked, onToggle }) {
  return (
    <div
      className="card card-interactive"
      onClick={onToggle}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: '0.55rem',
        opacity: checked ? 0.45 : 1,
        transition: 'opacity 0.2s',
      }}
    >
      <div className={`checkbox${checked ? ' checked' : ''}`}>
        {checked ? '✓' : ''}
      </div>
      <span
        className="body"
        style={{
          textDecoration: checked ? 'line-through' : 'none',
          flex: 1,
          fontSize: '0.85rem',
        }}
      >
        {label}
      </span>
    </div>
  );
}

export default function PrepPage({ api, toast }) {
  const { prep, loading } = api;
  const checked = prep.checked || [];
  const hasData = prep.priorities?.length || prep.schedule?.length || prep.emails?.length;

  useEffect(() => {
    api.load();
  }, []);

  if (loading.prep) {
    return (
      <div className="loading-state">
        <div className="spinner spinner-lg" />
        <span>Loading morning brief…</span>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="empty-state">
        <span className="empty-icon">☀️</span>
        <div>No morning brief data yet.</div>
        <div className="empty-hint">
          Run <strong>prep my day</strong> in Copilot CLI to populate.
        </div>
      </div>
    );
  }

  const checkedCount = checked.length;

  return (
    <div>
      {/* Greeting */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 className="h1">{prep.greeting || '☀️ Good morning'}</h1>
        <span className="caption">{prep.date}</span>
      </div>

      {checkedCount > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <button
            className="btn btn-sm"
            onClick={() => { api.clearPrepChecks(); toast('Checks cleared'); }}
          >
            Clear {checkedCount} checked
          </button>
        </div>
      )}

      {/* Priorities */}
      {prep.priorities?.length > 0 && (
        <section style={{ marginBottom: '1.5rem' }}>
          <div className="section-header">
            <span>🎯 Priorities</span>
            <span className="section-count">{prep.priorities.length}</span>
          </div>
          <div className="card-group">
            {prep.priorities.map((item, i) => {
              const id = `p-${i}`;
              return (
                <CheckItem
                  key={id}
                  label={typeof item === 'string' ? item : item.text || item.title || JSON.stringify(item)}
                  checked={checked.includes(id)}
                  onToggle={() => api.togglePrepCheck(id)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Schedule */}
      {prep.schedule?.length > 0 && (
        <section style={{ marginBottom: '1.5rem' }}>
          <div className="section-header">
            <span>📅 Schedule</span>
            <span className="section-count">{prep.schedule.length}</span>
          </div>
          <div className="card-group">
            {prep.schedule.map((mtg, i) => {
              const id = `s-${i}`;
              const isChecked = checked.includes(id);
              return (
                <div
                  key={id}
                  className="card card-interactive slide-up"
                  onClick={() => api.togglePrepCheck(id)}
                  style={{ opacity: isChecked ? 0.45 : 1, transition: 'opacity 0.2s' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem' }}>
                    <div className={`checkbox${isChecked ? ' checked' : ''}`}>
                      {isChecked ? '✓' : ''}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="body" style={{ fontWeight: 550, textDecoration: isChecked ? 'line-through' : 'none' }}>
                        {mtg.title || mtg.subject || mtg}
                      </div>
                      {(mtg.time || mtg.start) && (
                        <span className="caption">{mtg.time || mtg.start}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Emails */}
      {prep.emails?.length > 0 && (
        <section style={{ marginBottom: '1.5rem' }}>
          <div className="section-header">
            <span>✉️ Email Highlights</span>
            <span className="section-count">{prep.emails.length}</span>
          </div>
          <div className="card-group">
            {prep.emails.map((em, i) => {
              const id = `e-${i}`;
              const isChecked = checked.includes(id);
              return (
                <div
                  key={id}
                  className="card card-interactive slide-up"
                  onClick={() => api.togglePrepCheck(id)}
                  style={{ opacity: isChecked ? 0.45 : 1, transition: 'opacity 0.2s' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem' }}>
                    <div className={`checkbox${isChecked ? ' checked' : ''}`}>
                      {isChecked ? '✓' : ''}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="body" style={{ fontWeight: 550, textDecoration: isChecked ? 'line-through' : 'none' }}>
                        {em.subject || em.title || em}
                      </div>
                      {em.from && <span className="caption">{em.from}</span>}
                      {em.snippet && (
                        <div className="caption" style={{ marginTop: '0.2rem' }}>{em.snippet}</div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Teams */}
      {prep.teams?.length > 0 && (
        <section>
          <div className="section-header">
            <span>💬 Teams</span>
            <span className="section-count">{prep.teams.length}</span>
          </div>
          <div className="card-group">
            {prep.teams.map((msg, i) => {
              const id = `t-${i}`;
              const isChecked = checked.includes(id);
              return (
                <CheckItem
                  key={id}
                  label={typeof msg === 'string' ? msg : msg.text || msg.summary || JSON.stringify(msg)}
                  checked={isChecked}
                  onToggle={() => api.togglePrepCheck(id)}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
