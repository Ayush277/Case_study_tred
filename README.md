# HR Workflow Designer

> **Tredence Studio — Full Stack Engineering Intern Case Study**
> AI Agentic Platforms · Visual Workflow Builder

A full-stack React prototype that lets HR admins visually design, configure, and simulate internal workflows (onboarding, leave approval, document verification) using a drag-and-drop canvas powered by React Flow.

---

## Live Demo

```
http://localhost:5173
```

Demo credentials: `demo@tredence.com` / `demo1234`  
Or register a new account on the auth screen.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, `@xyflow/react` |
| Styling | Custom CSS (design tokens, dark theme) |
| State | `useNodesState`, `useEdgesState`, `useState` |
| API | Fetch + SSE streaming, AbortController |
| Mock Server | Node.js (Express-like JSON server) |
| Auth | JWT — Bearer token, localStorage session |

---

## Getting Started

```bash
# 1. Clone
git clone https://github.com/<your-username>/hr-workflow-designer
cd hr-workflow-designer

# 2. Install
npm install

# 3. Start mock API server (port 3001)
npm run server

# 4. Start Vite dev server (port 5173) — in a new terminal
npm run dev

# 5. Open http://localhost:5173
```

---

## Features

### Workflow Canvas
- Drag nodes from the sidebar onto the React Flow canvas
- Connect nodes with animated edges
- Select a node to edit it in the right-hand form panel
- Delete nodes or edges (select → `Delete` key)
- Basic structural validation before execution (missing Start/End, disconnected nodes)
- Empty-state guidance when the canvas is blank

### Node Types

| Node | Icon | Purpose |
|---|---|---|
| **Start** | ▶ | Workflow entry point — title + optional metadata |
| **Task** | 📋 | Human task — title, description, assignee, due date, custom fields |
| **Approval** | ✅ | Manager/HRBP approval — approver role, auto-approve threshold |
| **Automated Step** | ⚡ | System action — picks from mock `/automations`, dynamic params |
| **End** | 🏁 | Workflow exit — end message, summary flag |

### Node Configuration Forms
Every node type has a dedicated edit panel that slides in on selection. All fields are **controlled components** with clean state management. The Automated node fetches the action list from the mock API and renders dynamic parameter inputs based on the chosen action.

### Mock API Layer
The API module (`api/api.js`) is a thin, side-effect-free wrapper around `fetch()` with:
- JWT token injection on every request
- SSE streaming for execution events
- AbortController for mid-execution cancellation

Key endpoints:

```
POST  /api/auth/register      Register a new user
POST  /api/auth/login         Login → JWT token
GET   /api/workflows          List all workflows
POST  /api/workflows          Create workflow
PUT   /api/workflows/:id      Update workflow
DELETE/api/workflows/:id      Delete workflow
GET   /api/automations        Fetch available automation actions
POST  /api/execute/:id        Run workflow (SSE stream)
GET   /api/execute/:id/history Execution history
GET   /api/activity           Live activity feed (SSE)
```

### Workflow Execution / Sandbox Panel
- Serializes the full workflow graph (nodes + edges)
- Streams SSE events: `start` → `step` (per node) → `end`
- Each step updates the canvas node visually (running / success / failed states)
- ExecutionDrawer shows a live step-by-step log with timing
- History panel lets you revisit any past execution run
- Cancel button aborts mid-run via AbortController

### Bonus Features
- **Auth gate** — JWT register/login with localStorage session persistence
- **Live Activity Feed** — EventSource overlay with unread badge counter
- **Execution history** — view any past run with full step log
- **Mid-run cancellation** — AbortController cancel on the SSE fetch
- **Export/Import** — serialize workflow to JSON (architecture ready)

---

## Architecture

```
src/
├── App.jsx                  # Root: auth gate + Builder orchestrator
├── main.jsx                 # Vite entry
├── index.css                # Global design tokens + CSS classes
│
├── api/
│   └── api.js               # Pure fetch wrapper — token inject, SSE, cancel
│
├── utils/
│   └── index.js             # NODE_META registry + validate()
│
├── pages/
│   └── AuthPage.jsx         # Login / register gate
│
└── components/
    ├── Canvas/
    │   └── Canvas.jsx        # ReactFlow wrapper, edge connect, empty state
    ├── Nodes/
    │   └── FlowNode.jsx      # Single memo'd node for all 5 types
    ├── Sidebar/
    │   └── Sidebar.jsx       # Workflow list + node-type palette
    ├── Forms/
    │   └── NodeForm.jsx      # Dynamic config panel per node type
    ├── Execution/
    │   └── ExecutionDrawer.jsx # SSE log + history viewer
    ├── Activity/
    │   └── LiveActivityFeed.jsx # Real-time overlay
    └── Help/
        └── HelpPanel.jsx     # Developer guide
```

### Key Design Decisions

**NODE_META registry** — A single object in `utils/index.js` maps each `nodeType` to its icon, color, background, and label. This drives the sidebar palette, node rendering, and form routing. Adding a new node type is a one-line registry entry — zero changes elsewhere.

**Single polymorphic FlowNode** — Rather than 5 separate node components, a single `FlowNode` wrapped in `memo()` renders conditionally on `data.nodeType`. This avoids code duplication and keeps the `nodeTypes` map trivial.

**SSE over EventSource** — Execution streaming uses `fetch() + ReadableStream` instead of the native `EventSource` API. This enables `Authorization` headers (which `EventSource` does not support) and `AbortController` cancellation for mid-run stops.

**Lift state to App.jsx** — All canvas state (`nodes`, `edges`, `selNode`) lives in the Builder component. Children receive data and callbacks as props. No Context or global store needed at this scope — keeps the data flow explicit and easy to trace.

**Separation of concerns** — The API module has no React imports; it's a pure async utility. Validation logic (`validate()`) is also framework-free. Either can be unit tested without React scaffolding.

---

## What I Completed vs. What I'd Add

### Completed
- [x] Drag-and-drop React Flow canvas with 5 custom node types
- [x] Dynamic per-node configuration forms (controlled components)
- [x] Mock API layer with all required endpoints
- [x] SSE execution streaming with per-node visual feedback
- [x] Execution history viewer
- [x] JWT auth gate (register + login)
- [x] Live activity feed with EventSource + badge counter
- [x] Workflow CRUD (create, save, load, delete)
- [x] Canvas validation (missing Start/End, empty edges)
- [x] Mid-run cancellation via AbortController

### Would Add With More Time
- [ ] **TypeScript** — full type coverage (`NodeData`, `WorkflowEdge`, `ExecutionStep` interfaces)
- [ ] **Undo/Redo** — `useReducer` + `immer` snapshot stack
- [ ] **Auto-layout** — `dagre` or `elkjs` for large graphs
- [ ] **Visual validation badges** — error indicators rendered on individual nodes
- [ ] **Jest + RTL unit tests** — `NodeForm`, `validate()`, `api.js`
- [ ] **Cypress E2E test** — create → run → verify full flow
- [ ] **Storybook** — stories for each node type and form variant
- [ ] **GitHub Actions CI/CD** — lint, test, Docker build pipeline
- [ ] **Kubernetes manifests** — deploy frontend + mock server as separate services

---

## Tricky Bug I Solved

**SSE stream chunk boundary issue** — When execution events arrived in rapid succession, the `ReadableStream` decoder occasionally delivered two SSE messages in a single `read()` chunk, or split one message across two reads. The naive approach of parsing each chunk directly caused malformed JSON errors.

**Fix:** Maintained a string buffer (`buf`) that accumulates decoded bytes. After each `read()`, the buffer is split on double-newlines (`\n\n`, the SSE message separator). All complete messages are processed; the last (potentially partial) segment is kept in the buffer for the next read. This is the correct RFC 8895 SSE framing approach and eliminated all race-condition parse errors.

---

## Assumptions

1. The mock server persists data in-memory (restarts clear state) — no database required per spec.
2. The "simulate" endpoint returns plausible step-by-step results but does not execute actual business logic.
3. Auth tokens are stored in `localStorage` — acceptable for a prototype; a production app would use `httpOnly` cookies.
4. The React Flow canvas is the primary interaction surface; no mobile/touch layout was optimized.

---

*Submitted for Tredence Studio — AI Agents Engineering Internship 2025*
