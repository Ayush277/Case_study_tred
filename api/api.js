const BASE = '/api';
const token = () => localStorage.getItem('hrflow_token');

async function req(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token()) headers['Authorization'] = `Bearer ${token()}`;
  const r = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `${method} ${path} failed`);
  return data;
}

// Auth
export const register = (b) => req('POST', '/auth/register', b);
export const login    = (b) => req('POST', '/auth/login', b);
export const getMe    = ()  => req('GET',  '/auth/me');

// Workflows
export const getWorkflows   = ()        => req('GET',    '/workflows');
export const getWorkflow    = (id)      => req('GET',    `/workflows/${id}`);
export const createWorkflow = (b)       => req('POST',   '/workflows', b);
export const updateWorkflow = (id, b)   => req('PUT',    `/workflows/${id}`, b);
export const deleteWorkflow = (id)      => req('DELETE', `/workflows/${id}`);

// Automations
export const getAutomations = ()        => req('GET', '/automations');

// Execution history
export const getHistory = (wfId) => req('GET', `/execute/${wfId}/history`);

// SSE run – streams events from the server
export function runWorkflow(workflowId, { onStart, onStep, onEnd, onError }) {
  const controller = new AbortController();
  let buf = '';

  fetch(`${BASE}/execute/${workflowId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token()}` },
    signal: controller.signal,
  }).then(async (res) => {
    if (!res.ok) { onError?.({ message: `Server error ${res.status}` }); return; }
    const reader = res.body.getReader();
    const dec    = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const chunks = buf.split('\n\n');
      buf = chunks.pop() ?? '';
      for (const chunk of chunks) {
        const ev   = chunk.match(/^event: (.+)/m)?.[1]?.trim();
        const raw  = chunk.match(/^data: (.+)/ms)?.[1];
        if (!ev || !raw) continue;
        const data = JSON.parse(raw);
        if (ev === 'start') onStart?.(data);
        if (ev === 'step')  onStep?.(data);
        if (ev === 'end')   onEnd?.(data);
        if (ev === 'error') onError?.(data);
      }
    }
  }).catch(err => { if (err.name !== 'AbortError') onError?.({ message: err.message }); });

  return () => controller.abort();
}
