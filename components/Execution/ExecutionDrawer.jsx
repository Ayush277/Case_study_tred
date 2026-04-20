export default function ExecutionDrawer({ isRunning, steps, meta, history, onClose, onViewRun }) {
  if (!isRunning && steps.length === 0) return null;

  const dur = meta?.finishedAt && meta?.startedAt
    ? ((new Date(meta.finishedAt) - new Date(meta.startedAt)) / 1000).toFixed(1) + 's'
    : null;

  return (
    <div className="exec-drawer">
      <div className="exec-header">
        <div className="exec-title">
          {isRunning
            ? <><div className="pulse-dot" />Executing workflow…</>
            : <>
                <span style={{ color: meta?.status === 'failed' ? 'var(--danger)' : 'var(--success)' }}>
                  {meta?.status === 'failed' ? '✖' : '✔'}
                </span>
                {meta?.status === 'failed' ? 'Execution failed' : 'Execution complete'}
                {dur && <span style={{ color: 'var(--text3)', fontWeight: 400, fontSize: '0.75rem' }}>— {dur}</span>}
              </>}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="exec-meta">{steps.length} step{steps.length !== 1 ? 's' : ''}</span>
          <button className="exec-close" onClick={onClose}>✕</button>
        </div>
      </div>

      <div className="exec-steps">
        {steps.length === 0 && isRunning && (
          <div style={{ color: 'var(--text3)', fontSize: '0.8rem', textAlign: 'center', padding: '14px 0' }}>
            Connecting to backend…
          </div>
        )}

        {steps.map((s, i) => (
          <div key={s.id || i} className={`exec-step ${s.status}`}>
            <div className={`step-icon ${s.status}`}>
              {s.status === 'running' ? <div className="spinner-sm" /> : s.status === 'success' ? '✔' : s.status === 'failed' ? '✖' : '·'}
            </div>
            <div className="step-body">
              <div className="step-label">{s.label || s.nodeType}</div>
              <div className="step-msg">{s.message}</div>

              {s.output && Object.keys(s.output).length > 0 && (
                <div className="step-output">
                  {Object.entries(s.output).map(([k, v]) => {
                    const val = String(v);
                    // Email preview URL
                    const isPreview = k === 'previewUrl' && val.startsWith('http');
                    // File download
                    const isDownload = k === 'downloadUrl';
                    // File path
                    const isLog = k === 'logFile';
                    return (
                      <div key={k} className="step-output-row">
                        <span className="step-output-key">{k}</span>
                        {isPreview
                          ? <a href={val} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontSize: '0.72rem', textDecoration: 'underline' }}>📧 View Email ↗</a>
                          : isDownload
                          ? <a href={val} target="_blank" rel="noreferrer" style={{ color: 'var(--success)', fontSize: '0.72rem', textDecoration: 'underline' }}>📄 Download Doc ↗</a>
                          : isLog
                          ? <span className="step-output-val" style={{ color: 'var(--warn)' }}>📋 {val}</span>
                          : <span className="step-output-val">{val}</span>}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="step-time">
                <span>{s.startedAt ? new Date(s.startedAt).toLocaleTimeString() : ''}</span>
                {s.durationMs != null && <span>{s.durationMs}ms</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {history.length > 0 && !isRunning && (
        <div className="history-strip">
          <div className="history-strip-title">Recent Runs (from DB)</div>
          <div className="history-runs">
            {history.slice(0, 6).map(r => (
              <div key={r.id} className="history-run" onClick={() => onViewRun(r)}>
                <div className={`h-dot ${r.status}`} />
                <span style={{ flex: 1 }}>{new Date(r.started_at || r.startedAt).toLocaleString()}</span>
                <span style={{ color: r.status === 'success' ? 'var(--success)' : 'var(--danger)', fontSize: '0.7rem', fontWeight: 600 }}>{r.status}</span>
                <span style={{ color: 'var(--text3)', fontSize: '0.7rem', marginLeft: 8 }}>{(r.steps || []).length} steps</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
