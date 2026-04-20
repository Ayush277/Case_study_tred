import { useEffect, useState } from 'react';
import { getAutomations } from '../../api/api.js';
import { NODE_META } from '../../utils/index.js';

// Fallback so the form works even when backend is offline
const FALLBACK_AUTOMATIONS = [
  {
    id: 'send_email', name: 'Send Email', icon: '✉', category: 'Communication',
    description: 'Sends a real email via SMTP (Ethereal preview URL returned)',
    params: [
      { key: 'to',      label: 'To',      type: 'email',    required: true,  placeholder: 'recipient@example.com' },
      { key: 'subject', label: 'Subject', type: 'text',     required: true,  placeholder: 'Email subject' },
      { key: 'body',    label: 'Body',    type: 'textarea', required: false, placeholder: 'Email body…' },
    ],
  },
  {
    id: 'generate_doc', name: 'Generate Document', icon: '📄', category: 'Documents',
    description: 'Writes a real .html file to disk. A download link is returned.',
    params: [
      { key: 'template', label: 'Template', type: 'text', required: true,  placeholder: 'offer-letter' },
      { key: 'output',   label: 'Filename', type: 'text', required: false, placeholder: 'document.html' },
    ],
  },
  {
    id: 'slack_msg', name: 'Slack Message', icon: '💬', category: 'Communication',
    description: 'Posts to Slack (real webhook if URL provided) or logs to data/slack.log',
    params: [
      { key: 'channel',    label: 'Channel',     type: 'text',     required: true,  placeholder: '#general' },
      { key: 'message',    label: 'Message',     type: 'textarea', required: true,  placeholder: 'Your message…' },
      { key: 'webhookUrl', label: 'Webhook URL', type: 'url',      required: false, placeholder: 'https://hooks.slack.com/...' },
    ],
  },
  {
    id: 'create_jira', name: 'Create Jira Ticket', icon: '🎫', category: 'Project Management',
    description: 'Creates a ticket and logs to data/jira.log',
    params: [
      { key: 'project', label: 'Project Key', type: 'text', required: true, placeholder: 'HR' },
      { key: 'title',   label: 'Title',       type: 'text', required: true, placeholder: 'Ticket title' },
    ],
  },
  {
    id: 'send_sms', name: 'Send SMS', icon: '📱', category: 'Communication',
    description: 'Queues an SMS and logs to data/sms.log',
    params: [
      { key: 'phone',   label: 'Phone',   type: 'text',     required: true, placeholder: '+1234567890' },
      { key: 'message', label: 'Message', type: 'textarea', required: true, placeholder: 'SMS text…' },
    ],
  },
  {
    id: 'webhook', name: 'HTTP Webhook', icon: '🌐', category: 'Integration',
    description: 'Makes a real HTTP request to any URL using node-fetch',
    params: [
      { key: 'url',    label: 'URL',    type: 'url',  required: true,  placeholder: 'https://api.example.com/hook' },
      { key: 'method', label: 'Method', type: 'text', required: false, placeholder: 'POST' },
    ],
  },
];

export default function NodeForm({ node, onChange, onClose, onDelete }) {
  const [automations, setAutomations] = useState(FALLBACK_AUTOMATIONS);
  const [loading,     setLoading]     = useState(false);
  const [apiOk,       setApiOk]       = useState(null); // null=unknown, true=live, false=offline

  useEffect(() => {
    if (node?.data?.nodeType !== 'automated') return;
    setLoading(true);
    getAutomations()
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setAutomations(data);
          setApiOk(true);
        }
      })
      .catch(() => setApiOk(false))
      .finally(() => setLoading(false));
  }, [node?.id, node?.data?.nodeType]);

  if (!node) return (
    <div className="right-panel">
      <div className="rp-empty">
        <div style={{ fontSize: '2rem' }}>👆</div>
        <div>Click a node to edit it</div>
        <div style={{ color: 'var(--text3)', fontSize: '0.72rem' }}>Or add one from the sidebar</div>
      </div>
    </div>
  );

  const { data } = node;
  const m    = NODE_META[data.nodeType] || NODE_META.task;
  // KEY FIX: use functional update via full object so both keys apply atomically
  const set  = (k, v) => onChange(node.id, { ...data, [k]: v });
  const setP = (k, v) => onChange(node.id, { ...data, params: { ...(data.params || {}), [k]: v } });

  // KEY FIX: set actionId + reset params in ONE call instead of two sequential set() calls
  const selectAction = (actionId) => onChange(node.id, { ...data, actionId, params: {} });

  const sel = automations.find(a => a.id === data.actionId);

  return (
    <div className="right-panel">
      <div className="rp-header">
        <div className="rp-title">
          <span className="badge" style={{ background: m.bg, color: m.color }}>{m.icon} {m.label}</span>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          <button className="rp-close" style={{ color: 'var(--danger)' }} onClick={() => onDelete(node.id)} title="Delete node">🗑</button>
          <button className="rp-close" onClick={onClose} title="Close">✕</button>
        </div>
      </div>

      <div className="rp-body">
        <div className="field">
          <label>Label</label>
          <input value={data.label || ''} onChange={e => set('label', e.target.value)} placeholder="Node label" />
        </div>

        {/* ── TASK ──────────────────────────────────────────── */}
        {data.nodeType === 'task' && <>
          <div className="field-group-title">Task Details</div>
          <div className="field">
            <label>Description</label>
            <textarea value={data.description || ''} onChange={e => set('description', e.target.value)} placeholder="What needs to be done?" />
          </div>
          <div className="field">
            <label>Assignee email</label>
            <input value={data.assignee || ''} onChange={e => set('assignee', e.target.value)} placeholder="name@company.com" />
          </div>
          <div className="field">
            <label>Due Date</label>
            <input type="date" value={data.dueDate || ''} onChange={e => set('dueDate', e.target.value)} />
          </div>
        </>}

        {/* ── APPROVAL ──────────────────────────────────────── */}
        {data.nodeType === 'approval' && <>
          <div className="field-group-title">Approval Settings</div>
          <div className="field">
            <label>Approver Role</label>
            <select value={data.approverRole || 'Manager'} onChange={e => set('approverRole', e.target.value)}>
              {['Manager', 'Director', 'VP', 'HR Partner', 'CEO', 'CFO'].map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Approvals Required</label>
            <input type="number" min={1} max={10} value={data.threshold || 1} onChange={e => set('threshold', +e.target.value)} />
            <div className="field-hint">How many approvers must confirm</div>
          </div>
        </>}

        {/* ── AUTOMATED ─────────────────────────────────────── */}
        {data.nodeType === 'automated' && <>
          <div className="field-group-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            Automation
            <span style={{
              fontSize: '0.6rem', padding: '1px 6px', borderRadius: 99,
              background: apiOk === false ? 'rgba(248,113,113,.15)' : apiOk === true ? 'rgba(52,211,153,.12)' : 'rgba(79,142,247,.1)',
              color: apiOk === false ? 'var(--danger)' : apiOk === true ? 'var(--success)' : 'var(--text3)',
              border: '1px solid currentColor',
            }}>
              {loading ? '⏳ loading' : apiOk === false ? '⚠ offline (fallback)' : apiOk === true ? '✔ live API' : '…'}
            </span>
          </div>

          {/* Action selector — rendered as clickable cards for clarity */}
          <div className="field">
            <label>Select Action</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {automations.map(a => (
                <div
                  key={a.id}
                  onClick={() => selectAction(a.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                    border: `1px solid ${data.actionId === a.id ? 'var(--accent)' : 'var(--border)'}`,
                    background: data.actionId === a.id ? 'rgba(79,142,247,.1)' : 'var(--surface2)',
                    transition: 'all .12s',
                  }}
                >
                  <span style={{ fontSize: '1rem', flexShrink: 0 }}>{a.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{a.name}</div>
                    <div style={{ fontSize: '0.67rem', color: 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.description}</div>
                  </div>
                  {data.actionId === a.id && <span style={{ color: 'var(--accent)', fontSize: '0.8rem', flexShrink: 0 }}>✔</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic params for selected action */}
          {sel && <>
            <div className="field-group-title" style={{ marginTop: 6 }}>⚙ {sel.name} Parameters</div>
            {sel.params.map(p => (
              <div key={p.key} className="field">
                <label>{p.label}{p.required && <span style={{ color: 'var(--danger)' }}> *</span>}</label>
                {p.type === 'textarea'
                  ? <textarea value={(data.params || {})[p.key] || ''} onChange={e => setP(p.key, e.target.value)} placeholder={p.placeholder} />
                  : <input type={p.type || 'text'} value={(data.params || {})[p.key] || ''} onChange={e => setP(p.key, e.target.value)} placeholder={p.placeholder} />}
              </div>
            ))}
          </>}
        </>}

        {/* ── START / END ───────────────────────────────────── */}
        {(data.nodeType === 'start' || data.nodeType === 'end') && (
          <div style={{ fontSize: '0.79rem', color: 'var(--text2)', lineHeight: 1.7, background: 'var(--surface2)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
            {data.nodeType === 'start'
              ? '▶ Workflow begins here. All connected nodes execute after this.'
              : '🏁 All paths must end here. Execution completes when this node is reached.'}
          </div>
        )}

        <div style={{ marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: '0.67rem', color: 'var(--text3)', fontFamily: 'monospace' }}>
          id: {node.id}
        </div>
      </div>
    </div>
  );
}
