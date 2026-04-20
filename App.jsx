import { useState, useCallback, useEffect, useRef } from 'react';
import { ReactFlowProvider, useNodesState, useEdgesState } from '@xyflow/react';

import Sidebar           from './components/Sidebar/Sidebar.jsx';
import Canvas            from './components/Canvas/Canvas.jsx';
import NodeForm          from './components/Forms/NodeForm.jsx';
import ExecutionDrawer   from './components/Execution/ExecutionDrawer.jsx';
import LiveActivityFeed  from './components/Activity/LiveActivityFeed.jsx';
import HelpPanel         from './components/Help/HelpPanel.jsx';
import AuthPage          from './pages/AuthPage.jsx';

import {
  getWorkflows, createWorkflow, updateWorkflow, deleteWorkflow,
  runWorkflow, getHistory,
} from './api/api.js';
import { validate, NODE_META } from './utils/index.js';

let _ctr = 0;
const genId = (t) => `${t}-${Date.now()}-${_ctr++}`;

// ─────────────────────────────────────────────────────────────────────────────
function Builder({ user, onLogout }) {
  // Canvas state
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selNode, setSelNode]            = useState(null);

  // Workflows
  const [workflows, setWorkflows]  = useState([]);
  const [activeId,  setActiveId]   = useState(null);
  const [wfName,    setWfName]     = useState('New Workflow');
  const [isSaving,  setIsSaving]   = useState(false);

  // Execution
  const [isRunning,  setIsRunning]  = useState(false);
  const [execSteps,  setExecSteps]  = useState([]);
  const [execMeta,   setExecMeta]   = useState(null);
  const [showExec,   setShowExec]   = useState(false);
  const [history,    setHistory]    = useState([]);
  const cancelRef = useRef(null);

  // UI extras
  const [valErr,      setValErr]     = useState('');
  const [showMenu,    setShowMenu]   = useState(false);
  const [showFeed,    setShowFeed]   = useState(false);
  const [showHelp,    setShowHelp]   = useState(false);
  const [liveCount,   setLiveCount]  = useState(0); // activity event counter for badge

  // Load workflows on mount
  useEffect(() => {
    getWorkflows()
      .then(wfs => {
        setWorkflows(wfs);
        if (wfs.length > 0) loadWorkflow(wfs[0]);
      })
      .catch(() => {});
  }, []);

  // Subscribe to activity events for the badge counter
  useEffect(() => {
    const es = new EventSource('/api/activity');
    es.onmessage = () => {
      if (!showFeed) setLiveCount(c => c + 1);
    };
    return () => es.close();
  }, [showFeed]);

  const loadWorkflow = (wf) => {
    setActiveId(wf.id);
    setWfName(wf.name);
    setNodes(wf.nodes || []);
    setEdges(wf.edges || []);
    setSelNode(null);
    setExecSteps([]);
    setExecMeta(null);
    setShowExec(false);
    getHistory(wf.id).then(setHistory).catch(() => {});
  };

  const addNode = useCallback((type) => {
    const m  = NODE_META[type];
    const id = genId(type);
    const n  = {
      id, type,
      position: { x: 180 + (nodes.length % 4) * 40, y: 60 + nodes.length * 100 },
      data: { label: m.label, nodeType: type, description: '', assignee: '', dueDate: '', approverRole: 'Manager', threshold: 1, actionId: '', params: {} },
    };
    setNodes(nds => [...nds, n]);
    setSelNode(n);
  }, [nodes, setNodes]);

  const updateNode = useCallback((id, data) => {
    setNodes(nds => nds.map(n => n.id === id ? { ...n, data } : n));
    setSelNode(p => p?.id === id ? { ...p, data } : p);
  }, [setNodes]);

  const deleteNode = useCallback((id) => {
    setNodes(nds => nds.filter(n => n.id !== id));
    setEdges(eds => eds.filter(e => e.source !== id && e.target !== id));
    setSelNode(null);
  }, [setNodes, setEdges]);

  const save = async () => {
    setIsSaving(true);
    try {
      const payload = { name: wfName, description: '', nodes, edges };
      if (activeId) {
        const upd = await updateWorkflow(activeId, payload);
        setWorkflows(wfs => wfs.map(w => w.id === activeId ? upd : w));
      } else {
        const created = await createWorkflow(payload);
        setWorkflows(wfs => [created, ...wfs]);
        setActiveId(created.id);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const newWorkflow = () => {
    setActiveId(null); setWfName('New Workflow');
    setNodes([]); setEdges([]); setSelNode(null);
    setExecSteps([]); setExecMeta(null); setShowExec(false);
  };

  const delWorkflow = async (id) => {
    await deleteWorkflow(id).catch(() => {});
    setWorkflows(wfs => wfs.filter(w => w.id !== id));
    if (activeId === id) newWorkflow();
  };

  const run = async () => {
    const errs = validate(nodes, edges);
    if (errs.length) { setValErr(errs[0]); setTimeout(() => setValErr(''), 3500); return; }

    let wfId = activeId;
    try {
      if (wfId) {
        await updateWorkflow(wfId, { name: wfName, nodes, edges });
      } else {
        const c = await createWorkflow({ name: wfName, description: '', nodes, edges });
        setWorkflows(wfs => [c, ...wfs]);
        setActiveId(c.id);
        wfId = c.id;
      }
    } catch { return; }

    setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, _exec: undefined } })));
    setExecSteps([]); setExecMeta(null);
    setIsRunning(true); setShowExec(true); setSelNode(null);
    cancelRef.current?.();

    const cancel = runWorkflow(wfId, {
      onStart: (d) => setExecMeta(d),
      onStep:  (s) => {
        setExecSteps(prev => {
          const idx = prev.findIndex(x => x.id === s.id);
          return idx >= 0 ? prev.map((x, i) => i === idx ? s : x) : [...prev, s];
        });
        setNodes(nds => nds.map(n => n.id === s.nodeId ? { ...n, data: { ...n.data, _exec: s.status } } : n));
      },
      onEnd:   (d) => {
        setIsRunning(false);
        setExecMeta(p => ({ ...p, ...d }));
        if (wfId) getHistory(wfId).then(setHistory).catch(() => {});
      },
      onError: (e) => {
        console.error(e);
        setIsRunning(false);
        setExecMeta(p => ({ ...p, status: 'failed' }));
      },
    });
    cancelRef.current = cancel;
  };

  const liveNode = selNode ? nodes.find(n => n.id === selNode.id) ?? null : null;
  const initials = user?.name?.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase() || 'U';

  const logout = () => {
    localStorage.removeItem('hrflow_token');
    localStorage.removeItem('hrflow_user');
    onLogout();
  };

  const openFeed = () => { setShowFeed(true); setLiveCount(0); };

  return (
    <div className="app" onClick={() => setShowMenu(false)}>
      {/* Top bar */}
      <header className="topbar">
        <div className="topbar-logo">⚙ HR Flow</div>
        <input className="topbar-name" value={wfName} onChange={e => setWfName(e.target.value)} placeholder="Workflow name" />
        <button className="btn btn-ghost" onClick={save} disabled={isSaving}>{isSaving ? '⏳ Saving…' : '💾 Save'}</button>
        <button className="btn btn-primary" onClick={run} disabled={isRunning}>{isRunning ? '⏳ Running…' : '▶ Run'}</button>

        <div className="topbar-spacer" />

        {/* Activity feed button with live badge */}
        <button
          className="btn btn-ghost"
          onClick={openFeed}
          style={{ position: 'relative', gap: 7 }}
        >
          <span style={{ color: '#34d399' }}>◉</span> Live
          {liveCount > 0 && (
            <span style={{
              position: 'absolute', top: -4, right: -4,
              background: '#f87171', color: '#fff',
              fontSize: '0.6rem', fontWeight: 700,
              width: 16, height: 16, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>{liveCount > 99 ? '99+' : liveCount}</span>
          )}
        </button>

        {/* Files button */}
        <a href="/api/files" target="_blank" rel="noreferrer" className="btn btn-ghost" style={{ textDecoration: 'none' }}>
          📁 Files
        </a>

        {/* Help / Docs button */}
        <button className="btn btn-ghost" onClick={() => setShowHelp(true)} title="Developer guide">
          🤖 Help
        </button>

        <div style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>{user?.name}</div>
        <div className="avatar" onClick={e => { e.stopPropagation(); setShowMenu(m => !m); }}>
          {initials}
          {showMenu && (
            <div className="avatar-menu">
              <div style={{ padding: '8px 12px 4px', fontSize: '0.78rem', color: 'var(--text3)' }}>{user?.email}</div>
              <div className="avatar-menu-item" style={{ color: 'var(--text2)' }}
                onClick={() => { window.open('/api/activity/log', '_blank'); }}>
                📊 Activity Log
              </div>
              <div className="avatar-menu-divider" />
              <button className="avatar-menu-item danger" onClick={logout}>🚪 Sign out</button>
            </div>
          )}
        </div>
      </header>

      <div className="body">
        <Sidebar
          workflows={workflows}
          activeId={activeId}
          onSelect={id => { const w = workflows.find(x => x.id === id); if (w) loadWorkflow(w); }}
          onNew={newWorkflow}
          onDelete={delWorkflow}
          onAddNode={addNode}
          onSave={save}
          onRun={run}
          isSaving={isSaving}
          isRunning={isRunning}
        />

        <Canvas
          nodes={nodes} edges={edges}
          onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
          setEdges={setEdges}
          onNodeClick={(_, n) => setSelNode(n)}
          onPaneClick={() => setSelNode(null)}
          validErr={valErr}
        >
          {showExec && (
            <ExecutionDrawer
              isRunning={isRunning}
              steps={execSteps}
              meta={execMeta}
              history={history}
              onClose={() => { setShowExec(false); cancelRef.current?.(); }}
              onViewRun={r => { setExecSteps(r.steps || []); setExecMeta(r); setIsRunning(false); }}
            />
          )}
        </Canvas>

        <NodeForm
          node={liveNode}
          onChange={updateNode}
          onClose={() => setSelNode(null)}
          onDelete={deleteNode}
        />
      </div>

      {/* Live Activity Feed overlay */}
      <LiveActivityFeed open={showFeed} onClose={() => setShowFeed(false)} />

      {/* Developer Help Panel */}
      <HelpPanel open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}

// Root — handles auth gate
export default function Root() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hrflow_user')); } catch { return null; }
  });

  if (!user) return <AuthPage onAuth={u => setUser(u)} />;
  return (
    <ReactFlowProvider>
      <Builder user={user} onLogout={() => setUser(null)} />
    </ReactFlowProvider>
  );
}
