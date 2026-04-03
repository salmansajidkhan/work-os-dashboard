# Work OS Dashboard

AI-native personal operating system dashboard for PMs.

## What Problem It Solves

Product managers live across a dozen tools. Tasks in one app, meetings in another, partner tracking in a spreadsheet, expert knowledge locked in people's heads, and morning prep that takes 30 minutes of context-switching before real work begins.

Work OS Dashboard consolidates all of it into a single, real-time interface backed by AI agents. Instead of jumping between tools to piece together your day, you open one dashboard and everything is already there: your sprint board, your morning brief, your partner pipeline, your expert network, and a unified search across every data source you work with.

## Features

- **Task Management** - Kanban board with drag-and-drop status columns (Not Started, Started, Waiting, Hold, Done) plus list view, inline notes, tag filtering, and bulk actions. Tasks sync bidirectionally with Markdown source files.
- **Daily Prep Briefings** - AI-generated morning briefs that pull calendar events, email highlights, and chat summaries into a checklist you can work through at the start of each day.
- **Partner Onboarding Tracker** - Visual 19-step progress tracker for partner lifecycle management with step completion toggling directly from the dashboard.
- **Expert Finder Integration** - Search for domain experts across meeting transcripts and organizational data. Results include confidence scores, signal types, and supporting evidence.
- **Meeting Transcript Search** - Full-text search across all indexed meeting transcripts. Find who said what, when, and in which meeting.
- **Voice-Aware Email Composer** - Draft emails with audience-aware tone (peer, leadership, partner) using a structured voice profile. Drafts persist across sessions.
- **Responsive Dashboard** - Sidebar navigation, keyboard shortcuts, live connection status, and toast notifications. Works on desktop and tablet viewports.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React 19 + Vite 8                       │
│  ┌──────┐ ┌──────┐ ┌────────┐ ┌──────┐ ┌───────┐ ┌──────┐ │
│  │Tasks │ │ Prep │ │Partners│ │ Mail │ │Experts│ │Search│ │
│  └──┬───┘ └──┬───┘ └───┬────┘ └──┬───┘ └───┬───┘ └──┬───┘ │
└─────┼────────┼─────────┼────────┼─────────┼────────┼───────┘
      │        │         │        │         │        │
      ▼        ▼         ▼        ▼         ▼        ▼
┌─────────────────────────────────────────────────────────────┐
│                Express.js API (port 3005)                   │
│  /api/tasks  /api/prep  /api/partners  /api/mail  /api/    │
│  /api/experts  /api/search  /health                        │
└─────┬────────┬─────────┬────────┬─────────┬────────┬───────┘
      │        │         │        │         │        │
      ▼        ▼         ▼        ▼         ▼        ▼
┌──────────┐ ┌────────┐ ┌──────┐ ┌──────┐ ┌────────────────┐
│ Markdown │ │PrepMyDay│ │Partner│ │Writing│ │  Meeting       │
│  Files   │ │ Agent  │ │Onboard│ │ Voice │ │  Transcripts   │
└──────────┘ └────────┘ └──────┘ └──────┘ └────────────────┘
```

**Frontend:** React 19 with Vite 8. No CSS framework - custom design system with CSS custom properties for theming, tag colors, and status indicators. Hooks-based architecture with a single `useApi` hook managing all server communication and state.

**Backend:** Express.js server that reads and writes Markdown files as the source of truth. Tasks live in `active.md` (table format) and `backlog.md` (bullet format). The server parses Markdown on every request, so the dashboard always reflects the current file state.

**Agent Integrations:** The server connects to five companion AI agent projects via filesystem and dynamic imports:

| Agent Project | What It Provides |
|---------------|------------------|
| PrepMyDay | Morning briefing data (calendar, email, chat summaries) |
| Partner Onboarding | 19-step partner lifecycle tracking with JSON persistence |
| Expert Finder | Domain expert search across organizational signals |
| Meeting Transcript Store | Full-text search and expert extraction from meeting history |
| Writing Voice | Tone-aware email drafting with audience segmentation |

## How to Use

### Prerequisites

- Node.js 18+
- npm 9+

### Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/work-os-dashboard.git
cd work-os-dashboard

# Install dashboard dependencies
cd Dashboard
npm install

# Build the dashboard
npm run build
cd ..

# Install server dependencies
cd Server
npm install
```

### Running

```bash
# Start the API server (serves the built dashboard + API)
cd Server
node server.mjs
```

The dashboard opens at `http://localhost:3005`. The API is available at `http://localhost:3005/api/tasks`.

### Development Mode

```bash
# Terminal 1: Start the API server
cd Server
node server.mjs

# Terminal 2: Start Vite dev server with hot reload
cd Dashboard
npm run dev
```

### Task File Format

Tasks are stored as plain Markdown. The server parses these files on each request:

**active.md** (table format):
```markdown
## In Progress

| Task | Tag | Status |
|------|-----|--------|
| Build onboarding flow | `#platform` | 🚀 Started |
| Review API contracts | `#backend` | ⏳ Waiting on others |
```

**backlog.md** (bullet format):
```markdown
## Platform Work

- Audit permission model `#platform`
- Write integration tests for auth flow `#backend`
```

## Screenshots

> Screenshots coming soon. The dashboard features a dark-themed sidebar layout with six content pages, a Kanban task board with color-coded tags, and a morning prep checklist view.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI Framework | React 19 |
| Build Tool | Vite 8 |
| API Server | Express 4 |
| Data Format | Markdown (tables + bullets) |
| State Persistence | JSON files (notes, drafts, prep data) |
| Styling | Custom CSS with design tokens |
| Agent Protocol | MCP (Model Context Protocol) |

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/tasks` | Fetch active tasks, backlog, and notes |
| `POST` | `/api/tasks` | Create a new task (active or backlog) |
| `PATCH` | `/api/tasks/status` | Update task status |
| `PATCH` | `/api/tasks/tag` | Update task tag |
| `PATCH` | `/api/tasks/note` | Add or update a task note |
| `PATCH` | `/api/tasks/title` | Rename a task |
| `DELETE` | `/api/tasks` | Remove a task |
| `GET` | `/api/partners` | List all partners with onboarding progress |
| `PATCH` | `/api/partners/step` | Toggle a partner onboarding step |
| `GET` | `/api/prep` | Fetch morning prep briefing data |
| `PATCH` | `/api/prep/check` | Mark a prep item as completed |
| `GET` | `/api/search?q=...` | Search meeting transcripts |
| `GET` | `/api/experts?q=...` | Search for domain experts |
| `POST` | `/api/mail/draft` | Generate a voice-aware email draft |
| `GET` | `/api/mail/drafts` | Fetch saved email drafts |
| `GET` | `/health` | Server health check |

## Design Decisions

| Decision | Rationale |
|----------|-----------|
| Markdown as source of truth | Version-controllable, human-readable, zero vendor lock-in. Files are useful with or without the dashboard. |
| No database | Tasks, notes, and partner data are small enough to read from disk on every request. This keeps the system portable and inspectable. |
| Single `useApi` hook | All data fetching, polling, and mutations flow through one hook, keeping component code focused on rendering. |
| Custom CSS over frameworks | Full control over the design system. CSS custom properties enable consistent theming without runtime overhead. |
| Express serves the built dashboard | One `node server.mjs` command runs everything. No nginx, no Docker, no reverse proxy needed for local use. |

## Status

**Active** - Under active development. The dashboard and server are fully functional with all six pages operational.

## License

MIT
