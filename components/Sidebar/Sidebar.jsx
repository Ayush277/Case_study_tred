import { NODE_META } from '../../utils/index.js';

export default function Sidebar({ workflows, activeId, onSelect, onNew, onDelete, onAddNode, onSave, onRun, isSaving, isRunning }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <div className="sidebar-label">Add Nodes</div>
        <div className="node-palette">
          {Object.entries(NODE_META).map(([type, m]) => (
            <div key={type} className="node-chip" onClick={() => onAddNode(type)}>
              <span className="node-chip-dot" style={{ background: m.color }} />
              <span>{m.icon}</span>
              <span>{m.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-div" />

      <div className="sidebar-section">
        <div className="sidebar-label">
          Workflows
          <button className="sidebar-label-btn" onClick={onNew}>＋ New</button>
        </div>
      </div>

      <div className="sidebar-wf-list">
        {workflows.length === 0 && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text3)', textAlign: 'center', padding: '12px 0' }}>
            No workflows yet
          </div>
        )}
        {workflows.map(wf => (
          <div key={wf.id} className={`wf-item${wf.id === activeId ? ' active' : ''}`} onClick={() => onSelect(wf.id)}>
            <div>
              <div className="wf-item-name">{wf.name}</div>
              <div className="wf-item-meta">{(wf.nodes || []).length} nodes • {wf.status}</div>
            </div>
            <button className="wf-item-del" onClick={e => { e.stopPropagation(); onDelete(wf.id); }} title="Delete">✕</button>
          </div>
        ))}
      </div>

      <div className="sidebar-div" />
      <div className="sidebar-bottom">
        <button className="btn btn-ghost" onClick={onSave} disabled={isSaving} style={{ width: '100%' }}>
          {isSaving ? '⏳ Saving…' : '💾 Save Workflow'}
        </button>
        <button className="btn btn-primary" onClick={onRun} disabled={isRunning} style={{ width: '100%' }}>
          {isRunning ? '⏳ Running…' : '▶ Run Workflow'}
        </button>
      </div>
    </aside>
  );
}
