import { useState } from 'react';

const SIGNAL_MAP = {
  'speaker':           '🎤 Speaker',
  'organizer':         '📋 Organizer',
  'action-item-owner': '✅ Action Items',
  'attendee':          '👤 Attendee',
  'people':            '👤 Profile',
  'email':             '📧 Email',
  'meeting':           '📅 Meeting',
  'document':          '📄 Documents',
  'teams':             '💬 Teams',
  'devops':            '🔧 DevOps',
};

const MEDALS = ['🥇', '🥈', '🥉'];

export default function ExpertsPage({ api, toast }) {
  const [query, setQuery] = useState('');

  const handleSearch = () => {
    if (query.trim()) api.searchExperts(query.trim());
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  const results = api.experts?.results || [];

  return (
    <div>
      <h1 className="h1" style={{ marginBottom: '1.25rem' }}>🔍 Experts</h1>

      {/* Search bar */}
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.25rem' }}>
        <input
          className="input"
          placeholder="Search for a topic…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className="btn btn-primary"
          onClick={handleSearch}
          disabled={!query.trim() || api.loading.experts}
        >
          {api.loading.experts ? <span className="spinner" /> : 'Search'}
        </button>
      </div>

      {/* Loading */}
      {api.loading.experts && (
        <div className="loading-state">
          <div className="spinner spinner-lg" />
          <span>Searching experts…</span>
        </div>
      )}

      {/* Results */}
      {!api.loading.experts && results.length > 0 && (
        <div className="card-group">
          {results.map((expert, i) => (
            <div key={expert.name || i} className="card slide-up">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
                {/* Rank medal */}
                <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>
                  {MEDALS[i] || `#${i + 1}`}
                </span>

                <div style={{ flex: 1 }}>
                  {/* Name + score */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                    <span className="body" style={{ fontWeight: 650, fontSize: '0.92rem' }}>
                      {expert.name}
                    </span>
                    {expert.score != null && (
                      <span className="tag" style={{ background: 'var(--accent-muted)', color: 'var(--accent)' }}>
                        {typeof expert.score === 'number' ? expert.score.toFixed(1) : expert.score}
                      </span>
                    )}
                  </div>

                  {/* Signal badges */}
                  {expert.signal_types?.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      {expert.signal_types.map(sig => (
                        <span key={sig} className="tag" style={{ background: 'var(--surface-hover)', color: 'var(--text-secondary)' }}>
                          {SIGNAL_MAP[sig] || sig}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Meta row */}
                  <div className="caption" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {expert.meeting_count != null && (
                      <span>📅 {expert.meeting_count} meetings</span>
                    )}
                    {expert.latest_activity && (
                      <span>🕐 {expert.latest_activity}</span>
                    )}
                  </div>

                  {/* Evidence */}
                  {expert.evidence?.length > 0 && (
                    <div style={{ marginTop: '0.4rem' }}>
                      <div className="input-label">Evidence</div>
                      <ul style={{ paddingLeft: '1rem', margin: 0 }}>
                        {expert.evidence.map((ev, j) => (
                          <li key={j} className="caption" style={{ marginBottom: '0.15rem' }}>
                            {typeof ev === 'string' ? ev : ev.text || ev.summary || JSON.stringify(ev)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!api.loading.experts && results.length === 0 && !api.experts?.query && (
        <div className="empty-state">
          <span className="empty-icon">🔍</span>
          <div>Search for a topic to find internal experts.</div>
          <div className="empty-hint">
            Searches meeting transcripts. For full 7-signal search, use <strong>find expert</strong> in CLI.
          </div>
        </div>
      )}

      {/* No results */}
      {!api.loading.experts && results.length === 0 && api.experts?.query && (
        <div className="empty-state">
          <span className="empty-icon">🤷</span>
          <div>No experts found for "{api.experts.query}"</div>
          <div className="empty-hint">Try a different search term or broader topic.</div>
        </div>
      )}
    </div>
  );
}
