import { useState, useEffect } from 'react';

const STEPS = [
  'New Application',
  'Process Application',
  'Certification',
  'Hardware/Collaborate/PC',
  'Interview',
  'PUA Check',
  'Kevin Approval',
  'Membership Approved',
  'NDA',
  'API Agreement',
  'Attestation',
  'Process Contacts',
  'Collaborate Engagements',
  'Bug Sync',
  'Add to MVI',
  'Dashboard Access',
  'Driver Crash Data',
  'Welcome Email',
  'Teams + Republish',
];

function PartnerCard({ partner, expanded, onToggle }) {
  const steps = (partner.completedSteps || []);
  const completed = steps.length;
  const total = partner.totalSteps || STEPS.length;
  const pct = Math.round((completed / total) * 100);

  const isActive = partner.status === 'active' || (!partner.status || partner.status !== 'completed');
  const statusColor = isActive ? 'var(--green)' : 'var(--text-tertiary)';
  const statusBg = isActive ? 'var(--green-muted)' : 'var(--surface)';

  return (
    <div className="card card-interactive slide-up" onClick={() => onToggle(expanded ? null : partner.name)}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div style={{ flex: 1 }}>
          <div className="body" style={{ fontWeight: 600, fontSize: '0.9rem' }}>{partner.name}</div>
          {partner.applicant && <span className="caption">{partner.applicant?.name || ""} {partner.applicant?.email ? `· ${partner.applicant.email}` : ""}</span>}
        </div>
        <span className="tag" style={{ color: statusColor, background: statusBg }}>
          {isActive ? 'Active' : 'Completed'}
        </span>
      </div>

      {/* Progress bar */}
      <div style={{ marginTop: '0.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
          <span className="caption">{completed}/{total} steps</span>
          <span className="caption">{pct}%</span>
        </div>
        <div className="progress">
          <div
            className="progress-fill"
            style={{
              width: `${pct}%`,
              background: isActive ? 'var(--green)' : 'var(--text-tertiary)',
            }}
          />
        </div>
      </div>

      {/* Expanded checklist */}
      {expanded && (
        <div
          className="slide-up"
          onClick={(e) => e.stopPropagation()}
          style={{ marginTop: '0.75rem' }}
        >
          <div className="input-label" style={{ marginBottom: '0.35rem' }}>Onboarding Steps</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
            {STEPS.map((step, i) => {
              const done = steps.includes(i + 1);
              return (
                <div
                  key={i}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.45rem',
                    padding: '0.2rem 0',
                    opacity: done ? 0.6 : 1,
                  }}
                >
                  <span style={{ fontSize: '0.8rem', width: '1.1rem', textAlign: 'center' }}>
                    {done ? '✅' : '⬜'}
                  </span>
                  <span
                    className="caption"
                    style={{
                      color: done ? 'var(--text-secondary)' : 'var(--text-primary)',
                      textDecoration: done ? 'line-through' : 'none',
                      fontSize: '0.78rem',
                    }}
                  >
                    {i + 1}. {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PartnersPage({ api, toast }) {
  const [expanded, setExpanded] = useState(null);
  const partners = api.partners || [];

  const active = partners.filter(p => p.status === 'active' || (!p.status || p.status !== 'completed'));
  const completed = partners.filter(p => p.status === 'completed');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setExpanded(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!partners.length) {
    return (
      <div>
        <h1 className="h1" style={{ marginBottom: '1.25rem' }}>🤝 Partners</h1>
        <div className="empty-state">
          <span className="empty-icon">🤝</span>
          <div>No partner data loaded.</div>
          <div className="empty-hint">Start onboarding a partner via CLI to see them here.</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="h1" style={{ marginBottom: '1.25rem' }}>🤝 Partners</h1>

      {/* Active */}
      {active.length > 0 && (
        <section style={{ marginBottom: '1.25rem' }}>
          <div className="section-header" style={{ color: 'var(--green)' }}>
            <span>Active</span>
            <span className="section-count">{active.length}</span>
          </div>
          <div className="card-group">
            {active.map(p => (
              <PartnerCard
                key={p.name}
                partner={p}
                expanded={expanded === p.name}
                onToggle={setExpanded}
              />
            ))}
          </div>
        </section>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <section>
          <div className="section-header">
            <span>Completed</span>
            <span className="section-count">{completed.length}</span>
          </div>
          <div className="card-group">
            {completed.map(p => (
              <PartnerCard
                key={p.name}
                partner={p}
                expanded={expanded === p.name}
                onToggle={setExpanded}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

