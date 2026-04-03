import { useState, useEffect, useCallback, useRef } from 'react';

const API = '';

async function apiFetch(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...opts.headers },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export function useApi() {
  const [tasks, setTasks] = useState({ active: [], backlog: [], notes: {} });
  const [partners, setPartners] = useState([]);
  const [prep, setPrep] = useState({ greeting: '', date: '', schedule: [], emails: [], priorities: [], teams: [], checked: [] });
  const [drafts, setDrafts] = useState([]);
  const [experts, setExperts] = useState({ query: '', results: [] });
  const [search, setSearch] = useState({ query: '', results: {} });
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState({});

  const setLoad = (key, val) => setLoading(prev => val ? { ...prev, [key]: true } : (() => { const n = { ...prev }; delete n[key]; return n; })());

  const load = useCallback(async () => {
    try {
      await apiFetch('/health');
      setConnected(true);
      const [t, p, pr, d] = await Promise.all([
        apiFetch('/api/tasks'),
        apiFetch('/api/partners'),
        apiFetch('/api/prep'),
        apiFetch('/api/mail/drafts'),
      ]);
      setTasks(t);
      setPartners(p);
      if (pr && !pr.empty) setPrep(pr);
      setDrafts(d);
    } catch { setConnected(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (task, status) => {
    await apiFetch('/api/tasks/status', { method: 'PATCH', body: JSON.stringify({ task, status }) });
    await load();
  };

  const updateTag = async (task, tag) => {
    await apiFetch('/api/tasks/tag', { method: 'PATCH', body: JSON.stringify({ task, tag }) });
    await load();
  };

  const updateNote = async (task, note) => {
    await apiFetch('/api/tasks/note', { method: 'PATCH', body: JSON.stringify({ task, note }) });
  };

  const renameTask = async (oldTitle, newTitle) => {
    await apiFetch('/api/tasks/title', { method: 'PATCH', body: JSON.stringify({ oldTitle, newTitle }) });
    await load();
  };

  const deleteTask = async (task, source = 'active') => {
    await apiFetch('/api/tasks', { method: 'DELETE', body: JSON.stringify({ task, source }) });
    await load();
  };

  const addTask = async (task, tag, dest = 'active', note = '') => {
    await apiFetch('/api/tasks', { method: 'POST', body: JSON.stringify({ task, tag, dest, note, workstream: dest === 'backlog' ? 'New' : '' }) });
    await load();
  };

  const searchExperts = async (query) => {
    if (!query) return;
    setLoad('experts', true);
    try {
      const data = await apiFetch('/api/experts?q=' + encodeURIComponent(query));
      setExperts({ query, results: Array.isArray(data) ? data : [] });
    } catch (e) { console.error('Expert search failed:', e); }
    setLoad('experts', false);
  };

  const searchAll = async (query) => {
    if (!query) return;
    setLoad('search', true);
    try {
      const data = await apiFetch('/api/search?q=' + encodeURIComponent(query));
      setSearch({ query, results: data });
    } catch (e) { console.error('Search failed:', e); }
    setLoad('search', false);
  };

  const draftEmail = async (prompt, to, audience) => {
    setLoad('mail', true);
    try {
      const draft = await apiFetch('/api/mail/draft', { method: 'POST', body: JSON.stringify({ prompt, to, audience }) });
      setDrafts(prev => [draft, ...prev]);
    } catch (e) { console.error('Draft failed:', e); }
    setLoad('mail', false);
  };

  const togglePrepCheck = async (id) => {
    const isChecked = prep.checked?.includes(id);
    const newChecked = isChecked ? prep.checked.filter(c => c !== id) : [...(prep.checked || []), id];
    setPrep(prev => ({ ...prev, checked: newChecked }));
    try { await apiFetch('/api/prep/check', { method: 'PATCH', body: JSON.stringify({ id, done: !isChecked }) }); }
    catch {}
  };

  const clearPrepChecks = async () => {
    setPrep(prev => ({ ...prev, checked: [] }));
    try { await apiFetch('/api/prep/check', { method: 'PATCH', body: JSON.stringify({ id: '__all__', done: false }) }); }
    catch {}
  };

  return {
    tasks, partners, prep, drafts, experts, search,
    connected, loading,
    load, updateStatus, updateTag, updateNote, renameTask, deleteTask, addTask,
    searchExperts, searchAll, draftEmail,
    togglePrepCheck, clearPrepChecks,
  };
}

export function useToast() {
  const [message, setMessage] = useState('');
  const timer = useRef(null);
  const toast = (msg) => {
    setMessage(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 2500);
  };
  return { message, toast };
}
