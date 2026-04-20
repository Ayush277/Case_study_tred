import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { NODE_META } from '../../utils/index.js';

const FlowNode = memo(({ data, selected }) => {
  const m  = NODE_META[data.nodeType] || NODE_META.task;
  const es = data._exec;
  let cls  = `flow-node${selected ? ' sel' : ''}`;
  if (es === 'running') cls += ' exec-running';
  if (es === 'success') cls += ' exec-success';
  if (es === 'failed' ) cls += ' exec-failed';

  return (
    <div className={cls}>
      {data.nodeType !== 'start' && <Handle type="target" position={Position.Top} style={{ top: -5 }} />}

      <div className="fn-header">
        <div className="fn-icon" style={{ background: m.bg, color: m.color }}>{m.icon}</div>
        <div className="fn-label">{data.label || m.label}</div>
        <span className="fn-badge" style={{ background: m.bg, color: m.color }}>{m.label}</span>
      </div>

      <div className="fn-body">
        {data.nodeType === 'task' && (
          <>
            {data.description && <div style={{ marginBottom: 3 }}>{data.description}</div>}
            <div className="fn-row"><span>Assignee</span><span className="fn-val">{data.assignee || '—'}</span></div>
            {data.dueDate && <div className="fn-row"><span>Due</span><span className="fn-val">{data.dueDate}</span></div>}
          </>
        )}
        {data.nodeType === 'approval' && (
          <div className="fn-row"><span>Approver</span><span className="fn-val">{data.approverRole || 'Manager'}</span></div>
        )}
        {data.nodeType === 'automated' && (
          <div className="fn-row"><span>Action</span><span className="fn-val">{data.actionId || '—'}</span></div>
        )}
        {data.nodeType === 'start' && <div style={{ color: '#34d399', fontWeight: 500 }}>Workflow entry point</div>}
        {data.nodeType === 'end'   && <div style={{ color: '#f87171', fontWeight: 500 }}>Workflow exit point</div>}

        {es === 'running' && <div className="fn-exec" style={{ color: '#fbbf24' }}><div className="spinner-sm" /> Executing…</div>}
        {es === 'success' && <div className="fn-exec" style={{ color: '#34d399' }}>✔ Done</div>}
        {es === 'failed'  && <div className="fn-exec" style={{ color: '#f87171' }}>✖ Failed</div>}
      </div>

      {data.nodeType !== 'end' && <Handle type="source" position={Position.Bottom} style={{ bottom: -5 }} />}
    </div>
  );
});

FlowNode.displayName = 'FlowNode';
export default FlowNode;
export const nodeTypes = { start: FlowNode, task: FlowNode, approval: FlowNode, automated: FlowNode, end: FlowNode };
