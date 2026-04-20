import { useEffect, useRef, useState } from 'react';

const LEVEL_COLOR = {
  info:    '#8892b0',
  success: '#34d399',
  warn:    '#fbbf24',
  error:   '#f87171',
};

const LEVEL_DOT = {
  info:    '●',
  success: '●',
  warn:    '◆',
  error:   '✖',
};

export default function LiveActivityFeed({ open, onClose }) {
  const [events, setEvents]   = useState([]);
  const [filter, setFilter]   = useState('all');
  const [paused, setPaused]   = useState(false);
  const bottomRef             = useRef(null);
  const evtRef                = useRef(null);
  const bufRef                = useRef([]);

  useEffect(() => {
    if (!open) return;

    // Load recent history first
    fetch('/api/activity/log')
      .then(r => r.json())
      .then(log => { bufRef.current = log; if (!paused) setEvents([...log]); })
      .catch(() => {});

    // Then stream live
    const es = new EventSource('/api/activity');
    evtRef.current = es;

    es.onmessage = (e) => {
      try {
        const ev = JSON.parse(e.data);
        bufRef.current = [...bufRef.current.slice(-499), ev];
        if (!paused) setEvents([...bufRef.current]);
      } catch {}
    };

    return () => { es.close(); evtRef.current = null; };
  }, [open]);

  // Auto-scroll
  useEffect(() => {
    if (!paused) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [events, paused]);

  // Update display from buffer when unpausing
  const togglePause = () => {
    if (paused) setEvents([...bufRef.current]);
    setPaused(p => !p);
  };

  const filtered = filter === 'all' ? events : events.filter(e => e.type === filter || e.level === filter);

  if (!open) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 500,
      background: 'rgba(8,11,18,.85)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }} onClick={onClose}>
      <div style={{
        width: 'min(780px, 96vw)', height: 'min(620px, 92vh)',
        background: 'var(--surface)', border: '1px solid var(--border2)',
        borderRadius: 'var(--r3)', display: 'flex', flexDirection: 'column',
        boxShadow: '0 24px 80px rgba(0,0,0,.7)',
      }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', fontWeight: 700 }}>
            <span style={{ color: '#34d399' }}>⬤</span> Live Activity Feed
            <span style={{ fontSize: '0.7rem', color: 'var(--text3)', fontWeight: 400 }}>({filtered.length} events)</span>
          </div>
          <div style={{ flex: 1 }} />

          {/* Type filters */}
          {['all','execution','action','auth','info','error'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '3px 8px', borderRadius: 99, border: '1px solid', fontFamily: 'inherit', cursor: 'pointer',
              fontSize: '0.7rem', fontWeight: 600, transition: 'all .12s',
              background: filter === f ? 'var(--accent)' : 'transparent',
              borderColor: filter === f ? 'var(--accent)' : 'var(--border)',
              color: filter === f ? '#fff' : 'var(--text2)',
            }}>{f}</button>
          ))}

          <button onClick={togglePause} style={{
            padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border)',
            background: 'var(--surface2)', color: paused ? 'var(--warn)' : 'var(--text2)',
            fontFamily: 'inherit', fontSize: '0.75rem', cursor: 'pointer',
          }}>{paused ? '▶ Resume' : '⏸ Pause'}</button>

          <button onClick={() => { bufRef.current = []; setEvents([]); }} style={{
            padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)',
            background: 'var(--surface2)', color: 'var(--danger)',
            fontFamily: 'inherit', fontSize: '0.72rem', cursor: 'pointer',
          }}>Clear</button>

          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: '1rem', padding: '2px 6px' }}>✕</button>
        </div>

        {/* Events list */}
        <div style={{ flex: 1, overflow: 'auto', padding: '8px 0', fontFamily: 'monospace' }}>
          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text3)', fontSize: '0.82rem' }}>
              No activity yet — run a workflow to see live events
            </div>
          )}
          {filtered.map((ev, i) => (
            <div key={ev.id || i} style={{
              padding: '5px 18px',
              borderBottom: '1px solid rgba(30,37,56,.4)',
              display: 'flex', gap: 12, alignItems: 'flex-start',
              animation: 'step-in .2s ease',
            }}>
              <span style={{ color: 'var(--text3)', fontSize: '0.68rem', whiteSpace: 'nowrap', paddingTop: 1, minWidth: 70 }}>
                {ev.ts ? new Date(ev.ts).toLocaleTimeString() : ''}
              </span>
              <span style={{ color: LEVEL_COLOR[ev.level] || '#8892b0', fontSize: '0.72rem', minWidth: 12 }}>
                {LEVEL_DOT[ev.level] || '●'}
              </span>
              <span style={{ fontSize: '0.75rem', color: ev.level === 'error' ? '#f87171' : ev.level === 'success' ? '#34d399' : 'var(--text)', flex: 1 }}>
                {ev.title}
                {ev.detail && <span style={{ color: 'var(--text2)', fontSize: '0.71rem' }}> — {ev.detail}</span>}
                {/* Show preview URL if it's an email preview */}
                {ev.meta?.previewUrl && (
                  <a href={ev.meta.previewUrl} target="_blank" rel="noreferrer"
                    style={{ color: 'var(--accent)', marginLeft: 6, fontSize: '0.7rem', textDecoration: 'underline' }}>
                    📧 View Email ↗
                  </a>
                )}
                {/* Show download link for generated files */}
                {ev.meta?.downloadUrl && (
                  <a href={ev.meta.downloadUrl} target="_blank" rel="noreferrer"
                    style={{ color: 'var(--success)', marginLeft: 6, fontSize: '0.7rem', textDecoration: 'underline' }}>
                    📄 Download ↗
                  </a>
                )}
              </span>
              <span style={{ fontSize: '0.65rem', color: 'var(--text3)', whiteSpace: 'nowrap', padding: '1px 5px', borderRadius: 4, background: 'var(--surface2)', border: '1px solid var(--border)' }}>
                {ev.type}
              </span>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Bottom links */}
        <div style={{ padding: '10px 18px', borderTop: '1px solid var(--border)', display: 'flex', gap: 16, flexShrink: 0 }}>
          {['emails','tasks','approvals','slack','jira'].map(type => (
            <a key={type} href={`/api/activity/logs/${type}`} target="_blank" rel="noreferrer"
              style={{ fontSize: '0.72rem', color: 'var(--accent)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
              📋 {type}.log ↗
            </a>
          ))}
          <span style={{ flex: 1 }} />
          <a href="/api/files" target="_blank" rel="noreferrer"
            style={{ fontSize: '0.72rem', color: 'var(--success)', textDecoration: 'none' }}>
            📁 Generated files ↗
          </a>
        </div>
      </div>
    </div>
  );
}
