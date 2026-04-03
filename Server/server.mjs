/**
 * Work OS Server — local API for the dashboard.
 * Reads/writes active.md, backlog.md, partner JSONs, transcript store.
 * Port 3005.
 */
import express from 'express';
import cors from 'cors';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE      = resolve(__dirname, '..');          // Work OS/
const WORKSPACE = resolve(BASE, '..');               // VSCode Projects/
const TASKS_DIR = join(BASE, 'Tasks');
const ACTIVE    = join(TASKS_DIR, 'active.md');
const BACKLOG   = join(TASKS_DIR, 'backlog.md');
const PARTNERS  = join(WORKSPACE, 'Partner Onboarding', 'data', 'partners');
const TRANSCRIPTS = join(WORKSPACE, 'Meeting Transcript Store');
const PORT = parseInt(process.env.PORT || '3005');

const app = express();
app.use(cors());
app.use(express.json());

// ── Serve dashboard ────────────────────────────────
// ── Serve dashboard (React build or legacy HTML) ───
const DASHBOARD_DIST = join(BASE, 'Dashboard', 'dist');
if (existsSync(DASHBOARD_DIST)) {
  app.use(express.static(DASHBOARD_DIST));
  app.get('/', (_req, res) => res.sendFile(join(DASHBOARD_DIST, 'index.html')));
} else {
  app.use(express.static(TASKS_DIR));
  app.get('/', (_req, res) => res.sendFile(join(TASKS_DIR, 'Dashboard.html')));
}

// ── Health ─────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ═══════════════════════════════════════════════════
//  TASK PARSING / WRITING
// ═══════════════════════════════════════════════════

function parseActive() {
  const md = readFileSync(ACTIVE, 'utf-8');
  const tasks = [];
  let currentSection = '';
  const lines = md.split(/\r?\n/);
  for (const line of lines) {
    const headMatch = line.match(/^## (.+)/);
    if (headMatch) { currentSection = headMatch[1].replace(/^[^\w]*/, '').trim(); continue; }
    const rowMatch = line.match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$/);
    if (rowMatch && !rowMatch[1].includes('---') && rowMatch[1].toLowerCase() !== 'task') {
      tasks.push({
        task: rowMatch[1].trim(),
        tag: rowMatch[2].replace(/`/g, '').trim(),
        status: rowMatch[3].trim(),
        section: currentSection,
      });
    }
  }
  return tasks;
}

function parseBacklog() {
  const md = readFileSync(BACKLOG, 'utf-8');
  const tasks = [];
  let currentWS = '';
  for (const line of md.split(/\r?\n/)) {
    const headMatch = line.match(/^## (.+)/);
    if (headMatch) { currentWS = headMatch[1].trim(); continue; }
    const itemMatch = line.match(/^- (.+)/);
    if (itemMatch) {
      const raw = itemMatch[1];
      const tagMatches = raw.match(/`(#[^`]+)`/g) || [];
      const tag = tagMatches.map(t => t.replace(/`/g, '')).join(' ').trim();
      const task = raw.replace(/`#[^`]+`/g, '').replace(/\s+/g, ' ').trim();
      tasks.push({ task, tag: tag || '', workstream: currentWS, status: '' });
    }
  }
  return tasks;
}

function writeStatusToActive(taskName, newStatus) {
  let md = readFileSync(ACTIVE, 'utf-8');
  const lines = md.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i].match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$/);
    if (row && row[1].trim() === taskName) {
      lines[i] = `| ${row[1].trim()} | ${row[2].trim()} | ${newStatus} |`;
      break;
    }
  }
  writeFileSync(ACTIVE, lines.join('\n'), 'utf-8');
}

function writeTagToActive(taskName, newTag) {
  let md = readFileSync(ACTIVE, 'utf-8');
  const lines = md.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i].match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$/);
    if (row && row[1].trim() === taskName) {
      lines[i] = `| ${row[1].trim()} | \`${newTag}\` | ${row[3].trim()} |`;
      break;
    }
  }
  writeFileSync(ACTIVE, lines.join('\n'), 'utf-8');
}

function renameTaskInActive(oldName, newName) {
  let md = readFileSync(ACTIVE, 'utf-8');
  const lines = md.split(/\r?\n/);
  let found = false;
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i].match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$/);
    if (row && row[1].trim() === oldName) {
      lines[i] = `| ${newName} | ${row[2].trim()} | ${row[3].trim()} |`;
      found = true;
      break;
    }
  }
  if (found) {
    writeFileSync(ACTIVE, lines.join('\n'), 'utf-8');
    const notes = readNotes();
    if (notes[oldName]) { notes[newName] = notes[oldName]; delete notes[oldName]; writeNotes(notes); }
  }
  return found;
}

function deleteTaskFromActive(taskName) {
  let md = readFileSync(ACTIVE, 'utf-8');
  const lines = md.split(/\r?\n/).filter(line => {
    const row = line.match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.*?)\s*\|\s*$/);
    return !(row && row[1].trim() === taskName);
  });
  writeFileSync(ACTIVE, lines.join('\n'), 'utf-8');
  const notes = readNotes(); delete notes[taskName]; writeNotes(notes);
}

function deleteTaskFromBacklog(taskName) {
  let md = readFileSync(BACKLOG, 'utf-8');
  const lines = md.split(/\r?\n/).filter(line => {
    const item = line.match(/^- (.+)/);
    if (!item) return true;
    const cleaned = item[1].replace(/`#[^`]+`/g, '').replace(/\s+/g, ' ').trim();
    return cleaned !== taskName;
  });
  writeFileSync(BACKLOG, lines.join('\n'), 'utf-8');
}

function addTaskToActive(task, tag, section) {
  let md = readFileSync(ACTIVE, 'utf-8');
  const target = section || 'In Progress';
  const sectionRegex = new RegExp(`^## .*${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'im');
  const lines = md.split(/\r?\n/);
  let insertIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (sectionRegex.test(lines[i])) {
      for (let j = i + 1; j < lines.length; j++) {
        if (lines[j].startsWith('##') || lines[j].startsWith('---') || (lines[j].trim() === '' && j > i + 3)) {
          insertIdx = j; break;
        }
        if (j === lines.length - 1) insertIdx = j + 1;
      }
      break;
    }
  }
  const newRow = `| ${task} | \`${tag}\` | |`;
  if (insertIdx >= 0) lines.splice(insertIdx, 0, newRow);
  else {
    const footerIdx = lines.findIndex(l => l.startsWith('---'));
    if (footerIdx > 0) lines.splice(footerIdx, 0, newRow); else lines.push(newRow);
  }
  writeFileSync(ACTIVE, lines.join('\n'), 'utf-8');
}

function addTaskToBacklog(task, tag, workstream) {
  let md = readFileSync(BACKLOG, 'utf-8');
  const ws = workstream || 'New';
  const newLine = `- ${task} \`${tag}\``;
  const lines = md.split(/\r?\n/);
  const wsRegex = new RegExp(`^## ${ws.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'im');
  let insertIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (wsRegex.test(lines[i])) {
      for (let j = i + 1; j < lines.length; j++) {
        if (lines[j].startsWith('##') || lines[j].trim() === '---') { insertIdx = j; break; }
        if (j === lines.length - 1) { insertIdx = j + 1; break; }
      }
      break;
    }
  }
  if (insertIdx >= 0) lines.splice(insertIdx, 0, newLine);
  else {
    const footerIdx = lines.findIndex(l => l.startsWith('---'));
    const section = `\n## ${ws}\n\n${newLine}\n`;
    if (footerIdx > 0) lines.splice(footerIdx, 0, section); else lines.push(section);
  }
  writeFileSync(BACKLOG, lines.join('\n'), 'utf-8');
}

// ═══════════════════════════════════════════════════
//  NOTES + DRAFTS (persisted in JSON files)
// ═══════════════════════════════════════════════════
const NOTES_FILE = join(TASKS_DIR, 'notes.json');
function readNotes() { if (!existsSync(NOTES_FILE)) return {}; try { return JSON.parse(readFileSync(NOTES_FILE, 'utf-8')); } catch { return {}; } }
function writeNotes(notes) { writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf-8'); }

const DRAFTS_FILE = join(TASKS_DIR, 'drafts.json');
function readDrafts() { if (!existsSync(DRAFTS_FILE)) return []; try { return JSON.parse(readFileSync(DRAFTS_FILE, 'utf-8')); } catch { return []; } }
function writeDrafts(drafts) { writeFileSync(DRAFTS_FILE, JSON.stringify(drafts, null, 2), 'utf-8'); }

const PREP_FILE = join(TASKS_DIR, 'prep.json');
function readPrep() { if (!existsSync(PREP_FILE)) return null; try { return JSON.parse(readFileSync(PREP_FILE, 'utf-8')); } catch { return null; } }

const PREP_CHECKED_FILE = join(TASKS_DIR, 'prep-checked.json');
function readPrepChecked() { if (!existsSync(PREP_CHECKED_FILE)) return []; try { return JSON.parse(readFileSync(PREP_CHECKED_FILE, 'utf-8')); } catch { return []; } }
function writePrepChecked(items) { writeFileSync(PREP_CHECKED_FILE, JSON.stringify(items, null, 2), 'utf-8'); }

// ═══════════════════════════════════════════════════
//  PARTNERS
// ═══════════════════════════════════════════════════
const STEPS = [
  'New Application','Process Application','Certification','Hardware/Collaborate/PC',
  'Interview','PUA Check','Kevin Approval','Membership Approved','NDA','API Agreement',
  'Attestation','Process Contacts','Collaborate Engagements','Bug Sync','Add to MVI',
  'Dashboard Access','Driver Crash Data','Welcome Email','Teams + Republish'
];

function loadPartners() {
  if (!existsSync(PARTNERS)) return [];
  const files = readdirSync(PARTNERS).filter(f => f.endsWith('.json'));
  return files.map(f => {
    try {
      const p = JSON.parse(readFileSync(join(PARTNERS, f), 'utf-8'));
      return {
        name: p.name || '', status: p.status || 'active',
        currentStep: p.currentStep || 1,
        currentStepTitle: STEPS[(p.currentStep || 1) - 1] || '',
        completedSteps: p.completedSteps || [], totalSteps: 19,
        applicant: p.applicant || {}, applicationDate: p.applicationDate || '',
        notes: p.notes || [],
      };
    } catch { return null; }
  }).filter(Boolean).sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1) || a.name.localeCompare(b.name));
}

// ═══════════════════════════════════════════════════
//  TRANSCRIPT SEARCH (dynamic import, cached)
// ═══════════════════════════════════════════════════
let _dbModule = null;
async function getDB() {
  if (_dbModule) return _dbModule;
  const dbPath = 'file:///' + join(TRANSCRIPTS, 'db.mjs').replace(/\\/g, '/');
  _dbModule = await import(dbPath);
  return _dbModule;
}

async function searchTranscripts(query, limit = 20) {
  try {
    const db = await getDB();
    const results = await db.search(query, { limit });
    return results.map(r => ({
      meeting: r.meeting_title,
      content: r.content,
      speaker: r.speaker,
      date: r.date,
    }));
  } catch (e) {
    console.error('Search error:', e.message);
    return [];
  }
}

async function findExperts(query, limit = 15) {
  try {
    const db = await getDB();
    return await db.findExperts(query, { limit });
  } catch (e) {
    console.error('Expert search error:', e.message);
    return [];
  }
}

// ═══════════════════════════════════════════════════
//  VOICE-AWARE EMAIL DRAFT GENERATOR
//  Uses Writing Voice profile rules for tone + structure
// ═══════════════════════════════════════════════════
const VOICE = {
  greetings: { peer: 'Hi', leadership: 'Hi', partner: 'Hi' },
  signoff: 'Thanks,\n-Salman',
  openers: {
    peer: ['Quick update:', 'Following up on this:', 'Wanted to share:', 'Here\'s what I have:'],
    leadership: ['Wanted to call your attention to:', 'Quick update:', 'Sharing a summary:', 'Following our review:'],
    partner: ['Following up on our conversation:', 'Wanted to share an update:', 'Quick update on this:'],
  },
  structure: [
    'Lead with purpose, never bury the lede.',
    'One clear ask per message, placed after context.',
    'Name owners, next steps, or limits.',
  ],
  avoid: ['Hope you\'re doing well', 'Just checking in', 'Best regards', 'Sincerely',
          'game-changing', 'massive win', 'exciting opportunity'],
};

function generateDraft(prompt, to, audience) {
  const nameFromEmail = to
    ? to.split('@')[0].split('.').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')
    : '';
  const greeting = `${VOICE.greetings[audience] || 'Hi'} ${nameFromEmail},`;

  // Extract subject: first sentence or first ~60 chars
  const firstSentence = prompt.match(/^[^.!?]+[.!?]?/)?.[0] || prompt;
  const subject = firstSentence.length > 60 ? firstSentence.substring(0, 57) + '...' : firstSentence;

  // Build structured body using voice profile rules
  const opener = VOICE.openers[audience]?.[Math.floor(Math.random() * VOICE.openers[audience].length)] || '';
  const sentences = prompt.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/).filter(Boolean);

  let body;
  if (sentences.length <= 2) {
    // Short prompt: context + ask format
    body = `${greeting}\n\n${opener} ${prompt}\n\nPlease let me know how you want to proceed.\n\n${VOICE.signoff}`;
  } else {
    // Longer prompt: structured with context and ask
    const context = sentences.slice(0, -1).join(' ');
    const ask = sentences[sentences.length - 1];
    body = `${greeting}\n\n${opener}\n\n${context}\n\n${ask}\n\n${VOICE.signoff}`;
  }

  return { subject, to, audience, body, ts: new Date().toISOString() };
}

// ═══════════════════════════════════════════════════
//  EXPERT CACHE (full CLI search results)
// ═══════════════════════════════════════════════════
const EXPERT_CACHE = join(TASKS_DIR, 'experts-cache.json');
function readExpertCache(query) {
  if (!existsSync(EXPERT_CACHE)) return null;
  try {
    const cache = JSON.parse(readFileSync(EXPERT_CACHE, 'utf-8'));
    // Return cached results if query matches and is less than 24h old
    if (cache.query?.toLowerCase() === query.toLowerCase()) {
      const age = Date.now() - new Date(cache.ts).getTime();
      if (age < 24 * 60 * 60 * 1000) return cache.results;
    }
  } catch {}
  return null;
}

// ═══════════════════════════════════════════════════
//  API ROUTES
// ═══════════════════════════════════════════════════

// GET /api/tasks
app.get('/api/tasks', (_req, res) => {
  try {
    const active = parseActive();
    const backlog = parseBacklog();
    const notes = readNotes();
    res.json({ active, backlog, notes });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/tasks
app.post('/api/tasks', (req, res) => {
  try {
    const { task, tag, dest, note, section, workstream } = req.body;
    if (dest === 'backlog') addTaskToBacklog(task, tag || '#macp', workstream);
    else addTaskToActive(task, tag || '#macp', section);
    if (note) { const notes = readNotes(); notes[task] = note; writeNotes(notes); }
    res.json({ ok: true, task, dest });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH /api/tasks/status
app.patch('/api/tasks/status', (req, res) => {
  try { const { task, status } = req.body; writeStatusToActive(task, status || ''); res.json({ ok: true, task, status }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH /api/tasks/tag
app.patch('/api/tasks/tag', (req, res) => {
  try { const { task, tag } = req.body; writeTagToActive(task, tag); res.json({ ok: true, task, tag }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH /api/tasks/note
app.patch('/api/tasks/note', (req, res) => {
  try {
    const { task, note } = req.body;
    const notes = readNotes();
    if (note) notes[task] = note; else delete notes[task];
    writeNotes(notes);
    res.json({ ok: true, task });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH /api/tasks/title — rename a task
app.patch('/api/tasks/title', (req, res) => {
  try {
    const { oldTitle, newTitle } = req.body;
    if (!oldTitle || !newTitle) return res.status(400).json({ error: 'oldTitle and newTitle required' });
    const found = renameTaskInActive(oldTitle, newTitle);
    if (!found) return res.status(404).json({ error: 'Task not found in active.md' });
    res.json({ ok: true, oldTitle, newTitle });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/tasks — remove a task
app.delete('/api/tasks', (req, res) => {
  try {
    const { task, source } = req.body;
    if (!task) return res.status(400).json({ error: 'task required' });
    if (source === 'backlog') deleteTaskFromBacklog(task);
    else deleteTaskFromActive(task);
    res.json({ ok: true, task });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/partners
app.get('/api/partners', (_req, res) => {
  try { res.json(loadPartners()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH /api/partners/step
app.patch('/api/partners/step', (req, res) => {
  try {
    const { partner, step, completed } = req.body;
    if (!partner || !step) return res.status(400).json({ error: 'partner and step required' });
    const files = readdirSync(PARTNERS).filter(f => f.endsWith('.json'));
    let found = false;
    for (const f of files) {
      const path = join(PARTNERS, f);
      const p = JSON.parse(readFileSync(path, 'utf-8'));
      if (p.name === partner) {
        if (!p.completedSteps) p.completedSteps = [];
        if (completed && !p.completedSteps.includes(step)) {
          p.completedSteps.push(step);
          p.completedSteps.sort((a, b) => a - b);
          p.notes = p.notes || [];
          p.notes.push(`[Step ${step}] Completed via dashboard on ${new Date().toISOString().split('T')[0]}`);
        } else if (!completed) {
          p.completedSteps = p.completedSteps.filter(s => s !== step);
        }
        for (let i = 1; i <= 19; i++) { if (!p.completedSteps.includes(i)) { p.currentStep = i; break; } }
        if (p.completedSteps.length === 19) p.currentStep = 19;
        writeFileSync(path, JSON.stringify(p, null, 2), 'utf-8');
        found = true;
        break;
      }
    }
    if (!found) return res.status(404).json({ error: 'Partner not found' });
    res.json({ ok: true, partner, step, completed });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/prep — read stored prep data + checked state
app.get('/api/prep', (_req, res) => {
  try {
    const data = readPrep();
    const checked = readPrepChecked();
    if (data) return res.json({ ...data, checked });
    res.json({ greeting: '', schedule: [], emails: [], teams: [], priorities: [], empty: true, checked });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH /api/prep/check — toggle a prep item as checked
app.patch('/api/prep/check', (req, res) => {
  try {
    const { id, done } = req.body;
    if (!id) return res.status(400).json({ error: 'id required' });
    if (id === '__all__' || id === '__clear__') {
      writePrepChecked([]);
      return res.json({ ok: true, checked: [] });
    }
    let checked = readPrepChecked();
    if (done && !checked.includes(id)) checked.push(id);
    else if (!done) checked = checked.filter(c => c !== id);
    writePrepChecked(checked);
    res.json({ ok: true, checked });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/search?q=...
app.get('/api/search', async (req, res) => {
  try {
    const q = req.query.q || '';
    if (!q) return res.json({ transcripts: [] });
    const transcripts = await searchTranscripts(q);
    res.json({ transcripts });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/experts?q=...
app.get('/api/experts', async (req, res) => {
  try {
    const q = req.query.q || '';
    if (!q) return res.json([]);
    // Check for cached full expert search (from CLI)
    const cached = readExpertCache(q);
    // Always get transcript-based results
    const transcriptResults = await findExperts(q);
    if (cached && cached.length) {
      // Merge: cached full results + transcript results (dedupe by name)
      const seen = new Set(cached.map(r => r.name?.toLowerCase()));
      const merged = [...cached];
      for (const t of transcriptResults) {
        if (!seen.has(t.name?.toLowerCase())) {
          merged.push({ ...t, source: 'transcripts' });
          seen.add(t.name?.toLowerCase());
        }
      }
      return res.json(merged);
    }
    // Transcript-only results
    res.json(transcriptResults.map(r => ({ ...r, source: 'transcripts' })));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/mail/draft — generate an email draft
app.post('/api/mail/draft', (req, res) => {
  try {
    const { prompt, to, audience } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt required' });
    const draft = generateDraft(prompt, to || '', audience || 'peer');
    const drafts = readDrafts();
    drafts.unshift(draft);
    if (drafts.length > 20) drafts.length = 20;
    writeDrafts(drafts);
    res.json(draft);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/mail/drafts — read stored drafts
app.get('/api/mail/drafts', (_req, res) => {
  try { res.json(readDrafts()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ═══════════════════════════════════════════════════
//  START
// ═══════════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`Work OS Server running on http://localhost:${PORT}`);
  console.log(`  Dashboard: http://localhost:${PORT}/`);
  console.log(`  API:       http://localhost:${PORT}/api/tasks`);
});
