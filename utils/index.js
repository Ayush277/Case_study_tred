export const NODE_META = {
  start:     { label: 'Start',     icon: '▶', color: '#34d399', bg: 'rgba(52,211,153,.18)' },
  task:      { label: 'Task',      icon: '📋', color: '#4f8ef7', bg: 'rgba(79,142,247,.18)' },
  approval:  { label: 'Approval',  icon: '✅', color: '#a78bfa', bg: 'rgba(167,139,250,.18)' },
  automated: { label: 'Automated', icon: '⚡', color: '#fbbf24', bg: 'rgba(251,191,36,.18)' },
  end:       { label: 'End',       icon: '🏁', color: '#f87171', bg: 'rgba(248,113,113,.18)' },
};

export function validate(nodes, edges) {
  if (!nodes.length)                                return ['Canvas is empty'];
  if (!nodes.some(n => n.data?.nodeType === 'start')) return ['Add a Start node'];
  if (!nodes.some(n => n.data?.nodeType === 'end'))   return ['Add an End node'];
  if (nodes.length > 1 && !edges.length)             return ['Connect your nodes with edges'];
  return [];
}
