import { useState } from 'react';

const SOURCE_CONFIG = {
  transcripts: { icon: '🎙️', label: 'Transcripts' },
  emails:      { icon: '📧', label: 'Emails' },
  documents:   { icon: '📄', label: 'Documents' },
  teams:       { icon: '💬', label: 'Teams' },
};

function ResultCard({ item, source }) {
  const title = item.title || item.subject || item.meeting || item.name || 'Untitled';
  const snippet = item.snippet || item.content || item.body || item.text || '';

  return (
    <div className="card card-interactive slide-up">
      <div className="body" style={{ fontWeight: 550, marginBottom: '0.2rem' }}>{title}</div>
      {snippet && (
        <div className="caption" style={{ fontStyle: 'italic', marginBottom: '0.3rem' }}>
          "{snippet.length > 200 ? snippet.slice(0, 200) + '…' : snippet}"
        </div>
      )}
      <div className="caption" style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
        {item.speaker && <span>🎤 {item.speaker}</span>}
        {item.from && <span>✉️ {item.from}</span>}
        {item.date && <span>📅 {item.date}</span>}
        {item.author && <span>👤 {item.author}</span>}
      </div>
    </div>
  );
}

export default function SearchPage({ api, toast }) {
  const [query, setQuery] = useState('');

  const handleSearch = () => {
    if (query.trim()) api.searchAll(query.trim());
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  const results = api.search?.results || {};
  const hasResults = Object.values(results).some(arr => Array.isArray(arr) && arr.length > 0);

  return (
    <div>
      <h1 className="h1" style={{ marginBottom: '1.25rem' }}>🔎 Find</h1>

      {/* Search bar */}
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.25rem' }}>
        <input
          className="input"
          placeholder="Search across all sources…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className="btn btn-primary"
          onClick={handleSearch}
          disabled={!query.trim() || api.loading.search}
        >
          {api.loading.search ? <span className="spinner" /> : 'Find'}
        </button>
      </div>

      {/* Loading */}
      {api.loading.search && (
        <div className="loading-state">
          <div className="spinner spinner-lg" />
          <span>Searching…</span>
        </div>
      )}

      {/* Grouped results */}
      {!api.loading.search && hasResults && (
        <div>
          {Object.entries(SOURCE_CONFIG).map(([key, cfg]) => {
            const items = results[key];
            if (!Array.isArray(items) || items.length === 0) return null;
            return (
              <section key={key} style={{ marginBottom: '1.25rem' }}>
                <div className="section-header">
                  <span>{cfg.icon} {cfg.label}</span>
                  <span className="section-count">{items.length}</span>
                </div>
                <div className="card-group">
                  {items.map((item, i) => (
                    <ResultCard key={i} item={item} source={key} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!api.loading.search && !hasResults && !api.search?.query && (
        <div className="empty-state">
          <span className="empty-icon">🔎</span>
          <div>Search across all sources</div>
          <div className="empty-hint">
            Find information across transcripts, emails, documents, and Teams messages.
          </div>
        </div>
      )}

      {/* No results */}
      {!api.loading.search && !hasResults && api.search?.query && (
        <div className="empty-state">
          <span className="empty-icon">🤷</span>
          <div>No results for "{api.search.query}"</div>
          <div className="empty-hint">Try different keywords or a broader search.</div>
        </div>
      )}
    </div>
  );
}
