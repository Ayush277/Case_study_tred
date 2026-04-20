import { useCallback } from 'react';
import { ReactFlow, Controls, Background, BackgroundVariant, addEdge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { nodeTypes } from '../Nodes/FlowNode.jsx';

export default function Canvas({ nodes, edges, onNodesChange, onEdgesChange, setEdges, onNodeClick, onPaneClick, validErr, children }) {
  const onConnect = useCallback(
    (p) => setEdges(e => addEdge({ ...p, animated: true, style: { strokeWidth: 2 } }, e)),
    [setEdges]
  );

  return (
    <div className="canvas-wrap">
      {nodes.length === 0 && (
        <div className="canvas-empty">
          <div className="canvas-empty-icon">🗂</div>
          <div className="canvas-empty-text">Add nodes from the sidebar to start building your workflow</div>
        </div>
      )}
      {validErr && <div className="val-toast">⚠ {validErr}</div>}

      <ReactFlow
        nodes={nodes} edges={edges}
        onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick} onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView fitViewOptions={{ padding: 0.3 }}
        deleteKeyCode="Delete"
        proOptions={{ hideAttribution: true }}
      >
        <Controls />
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#131829" />
      </ReactFlow>

      {children}
    </div>
  );
}
