import { useState } from 'react';

const AUDIENCES = ['Peer', 'Leadership', 'Partner'];

export default function MailPage({ api, toast }) {
  const [to, setTo] = useState('');
  const [audience, setAudience] = useState('');
  const [prompt, setPrompt] = useState('');

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    try {
      await api.draftEmail(prompt.trim(), to, audience);
      toast('✉️ Draft created');
      setPrompt('');
    } catch {
      toast('Failed to draft email');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    toast(`📋 ${label} copied`);
  };

  return (
    <div>
      <h1 className="h1" style={{ marginBottom: '1.25rem' }}>✉️ Mail</h1>

      {/* Compose card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="h2" style={{ marginBottom: '0.75rem' }}>Compose</div>

        <div style={{ marginBottom: '0.5rem' }}>
          <div className="input-label">To</div>
          <input
            className="input"
            placeholder="Recipient name or email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: '0.5rem' }}>
          <div className="input-label">Audience</div>
          <div style={{ display: 'flex', gap: '0.3rem' }}>
            {AUDIENCES.map(a => (
              <button
                key={a}
                className={`pill${audience === a ? ' active' : ''}`}
                onClick={() => setAudience(audience === a ? '' : a)}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '0.5rem' }}>
          <div className="input-label">Prompt</div>
          <textarea
            className="input"
            placeholder="Describe what you want to say…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={3}
          />
        </div>

        <button
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={!prompt.trim() || api.loading.mail}
        >
          {api.loading.mail ? (
            <>
              <span className="spinner" />
              Drafting…
            </>
          ) : (
            'Draft Email'
          )}
        </button>
      </div>

      {/* Drafts */}
      {api.drafts?.length > 0 && (
        <section>
          <div className="section-header">
            <span>📨 Drafts</span>
            <span className="section-count">{api.drafts.length}</span>
          </div>
          <div className="card-group">
            {api.drafts.map((draft, i) => (
              <div key={i} className="card slide-up">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <div>
                    <div className="body" style={{ fontWeight: 600 }}>{draft.subject || 'Untitled Draft'}</div>
                    {draft.to && <span className="caption">To: {draft.to}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyText(draft.subject || '', 'Subject')}
                      title="Copy subject"
                    >
                      📋 Subject
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyText(draft.body || '', 'Body')}
                      title="Copy body"
                    >
                      📋 Body
                    </button>
                  </div>
                </div>
                <div
                  className="mono"
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    padding: '0.65rem 0.75rem',
                    whiteSpace: 'pre-wrap',
                    maxHeight: '240px',
                    overflowY: 'auto',
                    lineHeight: 1.6,
                  }}
                >
                  {draft.body}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!api.drafts?.length && !api.loading.mail && (
        <div className="empty-state">
          <span className="empty-icon">✉️</span>
          <div>No drafts yet</div>
          <div className="empty-hint">Compose an email above to get started.</div>
        </div>
      )}
    </div>
  );
}
