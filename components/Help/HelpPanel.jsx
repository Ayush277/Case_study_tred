import { useState } from 'react';

const SECTIONS = [
  {
    id: 'overview',
    icon: '🗺',
    title: 'How It Works',
    content: [
      {
        heading: 'Architecture',
        text: 'HR Flow Studio is a full-stack app. The **React frontend** talks to an **Express + TypeScript backend** which stores all data in a local **SQLite database** (`server/data/hrflow.db`). When you run a workflow, the backend streams real-time progress using **Server-Sent Events (SSE)**.',
        diagram: [
          { from: 'Your Browser (React)', to: 'Vite :5173', arrow: '→' },
          { from: 'API requests', to: 'Express :3001', arrow: '→' },
          { from: 'Data', to: 'SQLite (hrflow.db)', arrow: '→' },
          { from: 'Execution', to: 'SSE stream → browser', arrow: '→' },
        ],
      },
    ],
  },
  {
    id: 'auth',
    icon: '🔐',
    title: 'Login & Auth',
    content: [
      {
        heading: 'How login works',
        text: 'When you register, your password is hashed with **bcryptjs** (12 salt rounds) and stored in the `users` table in SQLite. On login, bcrypt compares hashes. A **JWT token** (7-day expiry) is returned and stored in `localStorage`. Every API request sends this token in the `Authorization: Bearer <token>` header.',
      },
      {
        heading: 'Files involved',
        bullets: [
          '`server/src/routes/auth.ts` — register, login, /me endpoints',
          '`server/src/middleware/auth.ts` — JWT validation middleware',
          '`server/data/hrflow.db` — users table (id, name, email, hashed password)',
          '`src/pages/AuthPage.jsx` — login/register UI',
          '`src/api/api.js` — attaches token to every request',
        ],
      },
    ],
  },
  {
    id: 'canvas',
    icon: '🎨',
    title: 'Workflow Canvas',
    content: [
      {
        heading: 'Built with React Flow (@xyflow/react)',
        text: 'The canvas is powered by React Flow. Nodes are stored as arrays in React state and synced to the backend SQLite `workflows` table on Save. Edges connect nodes and define execution order.',
      },
      {
        heading: 'Node types',
        bullets: [
          '**Start** — Entry point; every workflow must have exactly one',
          '**Task** — Human task with assignee + due date. Logged to `data/tasks.log`',
          '**Approval** — Requires role-based approval. Logged to `data/approvals.log`',
          '**Automated** — Triggers a real backend action (email, file, webhook, etc.)',
          '**End** — Marks completion; all paths must reach this',
        ],
      },
      {
        heading: 'How data is saved',
        text: 'Clicking **Save** calls `PUT /api/workflows/:id`. Nodes and edges are serialized as JSON and stored in the `workflows` table. The backend owns the source of truth.',
      },
    ],
  },
  {
    id: 'automated',
    icon: '⚡',
    title: 'Automated Actions',
    content: [
      {
        heading: 'What actually runs on the backend',
        text: 'When an **Automated** node executes, the server calls `server/src/engine/actions.ts`. Each action produces real side-effects:',
      },
      {
        heading: 'Available actions',
        bullets: [
          '**✉ Send Email** — Uses `nodemailer` + Ethereal SMTP. A real email is sent. You get a **preview URL** (Ethereal) you can open in browser.',
          '**📄 Generate Document** — Writes a real `.html` file to `data/generated/`. You get a **Download Doc** link.',
          '**💬 Slack Message** — Sends to a real Slack webhook (if URL given), otherwise appends to `data/slack.log`.',
          '**🎫 Create Jira Ticket** — Generates ticket ID + appends to `data/jira.log`.',
          '**📱 Send SMS** — Queues message, appends to `data/sms.log`.',
          '**🌐 HTTP Webhook** — Makes a **real `fetch()` request** to any URL.',
        ],
      },
      {
        heading: 'Files involved',
        bullets: [
          '`server/src/engine/actions.ts` — all action handlers',
          '`server/src/routes/automations.ts` — GET /api/automations (action list)',
          '`server/data/generated/` — generated documents',
          '`server/data/*.log` — email, slack, jira, sms, tasks, approvals logs',
        ],
      },
    ],
  },
  {
    id: 'execution',
    icon: '▶',
    title: 'Workflow Execution',
    content: [
      {
        heading: 'How Run works (step by step)',
        bullets: [
          '1. Frontend auto-saves the workflow to SQLite',
          '2. Frontend sends `POST /api/execute/:workflowId` with JWT token',
          '3. Backend creates an execution record in the `executions` table',
          '4. Backend traverses nodes using **BFS** (breadth-first search) based on edges',
          '5. Each node is processed; real actions fire for Automated nodes',
          '6. Each step result is streamed back via **SSE** as `event: step` messages',
          '7. Frontend updates the execution drawer and node colors in real-time',
          '8. When done, the execution result is saved to SQLite with all step outputs',
        ],
      },
      {
        heading: 'Where execution data lives',
        bullets: [
          '`server/src/engine/executor.ts` — BFS traversal + SSE streaming',
          '`server/src/routes/execute.ts` — POST /api/execute/:id endpoint',
          '`server/data/hrflow.db` → `executions` table — all past runs stored here',
          '`GET /api/execute/:id/history` — returns past runs from DB',
        ],
      },
    ],
  },
  {
    id: 'activity',
    icon: '◉',
    title: 'Live Activity Feed',
    content: [
      {
        heading: 'What is it?',
        text: 'The **◉ Live** button opens a real-time feed of every server-side event. It uses a second SSE stream at `GET /api/activity`. The `ActivityBus` class in `server/src/engine/activity.ts` maintains a list of connected clients and broadcasts every event to all of them.',
      },
      {
        heading: 'Viewing logs directly',
        bullets: [
          '`GET /api/activity/log` — last 100 events as JSON',
          '`GET /api/activity/logs/emails` — email send log',
          '`GET /api/activity/logs/slack` — Slack message log',
          '`GET /api/activity/logs/jira` — Jira ticket log',
          '`GET /api/activity/logs/tasks` — task assignment log',
          '`GET /api/activity/logs/approvals` — approval log',
          '`GET /api/files` — list of all generated documents',
        ],
      },
    ],
  },
  {
    id: 'db',
    icon: '🗄',
    title: 'Database',
    content: [
      {
        heading: 'SQLite schema (server/data/hrflow.db)',
        bullets: [
          '**users** — id (UUID), name, email, password (bcrypt hash), role, created_at',
          '**workflows** — id, user_id (FK), name, description, nodes (JSON), edges (JSON), status, created_at, updated_at',
          '**executions** — id, workflow_id (FK), user_id, status, steps (JSON), started_at, finished_at',
        ],
      },
      {
        heading: 'Inspect the database',
        text: 'You can open `server/data/hrflow.db` with **DB Browser for SQLite** or run: `sqlite3 server/data/hrflow.db ".tables"` in the terminal.',
      },
    ],
  },
];

function renderText(text) {
  // Bold **text** rendering
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith('**') ? <strong key={i} style={{ color: 'var(--text)', fontWeight: 600 }}>{p.slice(2, -2)}</strong> : p
  );
}

function Section({ s }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 14, marginBottom: 6 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: '10px 0', textAlign: 'left', color: 'var(--text)' }}
      >
        <span style={{ fontSize: '1rem' }}>{s.icon}</span>
        <span style={{ fontWeight: 700, fontSize: '0.87rem', flex: 1 }}>{s.title}</span>
        <span style={{ color: 'var(--text3)', fontSize: '0.8rem' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingLeft: 6 }}>
          {s.content.map((c, ci) => (
            <div key={ci}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 5 }}>{c.heading}</div>
              {c.text && (
                <p style={{ fontSize: '0.775rem', color: 'var(--text2)', lineHeight: 1.7, margin: 0 }}>
                  {renderText(c.text)}
                </p>
              )}
              {c.diagram && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 6 }}>
                  {c.diagram.map((d, di) => (
                    <div key={di} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.73rem', fontFamily: 'monospace' }}>
                      <span style={{ color: 'var(--text2)', background: 'var(--surface2)', padding: '2px 7px', borderRadius: 5, border: '1px solid var(--border)' }}>{d.from}</span>
                      <span style={{ color: 'var(--accent)' }}>{d.arrow}</span>
                      <span style={{ color: 'var(--success)', background: 'rgba(52,211,153,.07)', padding: '2px 7px', borderRadius: 5, border: '1px solid rgba(52,211,153,.2)' }}>{d.to}</span>
                    </div>
                  ))}
                </div>
              )}
              {c.bullets && (
                <ul style={{ margin: '5px 0 0', paddingLeft: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {c.bullets.map((b, bi) => (
                    <li key={bi} style={{ fontSize: '0.755rem', color: 'var(--text2)', lineHeight: 1.6 }}>
                      {renderText(b)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HelpPanel({ open, onClose }) {
  const [activeSection, setActiveSection] = useState(null);

  if (!open) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 600,
      background: 'rgba(6,7,15,.82)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }} onClick={onClose}>
      <div style={{
        width: 'min(760px, 96vw)', height: 'min(680px, 94vh)',
        background: 'var(--surface)', border: '1px solid var(--border2)',
        borderRadius: 'var(--r3)', display: 'flex', flexDirection: 'column',
        boxShadow: '0 30px 90px rgba(0,0,0,.8)',
      }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ fontSize: '1.1rem' }}>🤖</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.93rem' }}>HR Flow Studio — Developer Guide</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text3)' }}>How everything is wired together</div>
          </div>
          <div style={{ flex: 1 }} />

          {/* Quick nav pills */}
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {SECTIONS.map(s => (
              <button key={s.id} onClick={() => {
                setActiveSection(s.id === activeSection ? null : s.id);
                document.getElementById(`help-sec-${s.id}`)?.scrollIntoView({ behavior: 'smooth' });
              }} style={{
                padding: '3px 8px', borderRadius: 99, border: '1px solid',
                fontFamily: 'inherit', cursor: 'pointer', fontSize: '0.68rem', fontWeight: 600,
                background: activeSection === s.id ? 'var(--accent)' : 'transparent',
                borderColor: activeSection === s.id ? 'var(--accent)' : 'var(--border)',
                color: activeSection === s.id ? '#fff' : 'var(--text2)', transition: 'all .12s',
              }}>{s.icon} {s.id}</button>
            ))}
          </div>

          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: '1rem', padding: '3px 7px', marginLeft: 4 }}>✕</button>
        </div>

        {/* Quick start banner */}
        <div style={{ padding: '10px 20px', background: 'rgba(79,142,247,.07)', borderBottom: '1px solid rgba(79,142,247,.15)', flexShrink: 0 }}>
          <div style={{ fontSize: '0.75rem', display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <span><span style={{ color: 'var(--accent)', fontWeight: 700 }}>Backend:</span> <code style={{ color: 'var(--text2)', fontSize: '0.72rem' }}>cd server && npm run dev</code></span>
            <span><span style={{ color: 'var(--accent)', fontWeight: 700 }}>Frontend:</span> <code style={{ color: 'var(--text2)', fontSize: '0.72rem' }}>npx vite --port 5173</code></span>
            <span><span style={{ color: 'var(--accent)', fontWeight: 700 }}>One-command:</span> <code style={{ color: 'var(--text2)', fontSize: '0.72rem' }}>bash start.sh</code></span>
            <span><span style={{ color: 'var(--success)', fontWeight: 700 }}>DB:</span> <code style={{ color: 'var(--text2)', fontSize: '0.72rem' }}>server/data/hrflow.db</code></span>
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '14px 22px' }}>
          {SECTIONS.map(s => (
            <div key={s.id} id={`help-sec-${s.id}`}>
              <Section s={s} />
            </div>
          ))}

          {/* API Reference */}
          <div style={{ marginTop: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.87rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>🔌</span> API Reference
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '4px 12px', fontSize: '0.72rem', fontFamily: 'monospace', alignItems: 'center' }}>
              {[
                ['POST', '/api/auth/register', 'Create account'],
                ['POST', '/api/auth/login', 'Get JWT token'],
                ['GET',  '/api/auth/me', 'Current user'],
                ['GET',  '/api/workflows', 'List all workflows'],
                ['POST', '/api/workflows', 'Create workflow'],
                ['PUT',  '/api/workflows/:id', 'Update workflow'],
                ['DELETE','/api/workflows/:id', 'Delete workflow'],
                ['POST', '/api/execute/:id', 'Run workflow (SSE)'],
                ['GET',  '/api/execute/:id/history', 'Past executions'],
                ['GET',  '/api/automations', 'Action list'],
                ['GET',  '/api/activity', 'Live event feed (SSE)'],
                ['GET',  '/api/activity/log', 'Last 100 events JSON'],
                ['GET',  '/api/files', 'Generated files list'],
                ['GET',  '/api/files/:name', 'Download a file'],
                ['GET',  '/api/activity/logs/:type', 'Tail a log file'],
                ['GET',  '/api/health', 'Server health check'],
              ].map(([method, path, desc], i) => (
                <>
                  <span key={`m${i}`} style={{ color: method === 'GET' ? 'var(--success)' : method === 'POST' ? 'var(--accent)' : method === 'DELETE' ? 'var(--danger)' : 'var(--warn)', fontWeight: 700, fontSize: '0.67rem' }}>{method}</span>
                  <span key={`p${i}`} style={{ color: 'var(--text2)' }}>{path}</span>
                  <span key={`d${i}`} style={{ color: 'var(--text3)', fontFamily: 'Inter, sans-serif', fontSize: '0.69rem' }}>{desc}</span>
                </>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '10px 20px', borderTop: '1px solid var(--border)', fontSize: '0.7rem', color: 'var(--text3)', display: 'flex', gap: 16, flexShrink: 0 }}>
          <a href="http://localhost:3001/api/health" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none' }}>🔧 Health check ↗</a>
          <a href="http://localhost:3001/api/activity/log" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none' }}>📊 Activity log ↗</a>
          <a href="http://localhost:3001/api/files" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none' }}>📁 Files ↗</a>
          <a href="http://localhost:3001/api/automations" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none' }}>⚡ Actions ↗</a>
          <span style={{ flex: 1 }} />
          <span>HR Flow Studio v2.0 — Express + SQLite + React Flow</span>
        </div>
      </div>
    </div>
  );
}
