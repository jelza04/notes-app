const express = require('express');
const os = require('os');

const APP_VERSION = process.env.APP_VERSION || '1.0.0';

// getNotes() returns the MongoDB "notes" collection, or null while the DB is not connected.
// Passing it in (instead of connecting here) lets the tests run without a database.
function createApp(getNotes = () => null) {
  const app = express();
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  // Home page: list notes + form to add one
  app.get('/', async (req, res) => {
    const notes = getNotes();
    const list = notes ? await notes.find().sort({ createdAt: -1 }).limit(50).toArray() : [];
    res.send(renderPage(list, Boolean(notes)));
  });

  // Add a note (from the HTML form or as JSON)
  app.post('/notes', async (req, res) => {
    const notes = getNotes();
    if (!notes) return res.status(503).json({ error: 'database not connected' });
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ error: 'text is required' });
    const doc = { text: text.slice(0, 200), createdAt: new Date() };
    await notes.insertOne(doc);
    if (req.is('application/json')) return res.status(201).json(doc);
    res.redirect('/');
  });

  // All notes as JSON
  app.get('/api/notes', async (req, res) => {
    const notes = getNotes();
    if (!notes) return res.status(503).json({ error: 'database not connected' });
    res.json(await notes.find().sort({ createdAt: -1 }).toArray());
  });

  // Health check: shows whether MongoDB is connected
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', version: APP_VERSION, database: getNotes() ? 'connected' : 'disconnected' });
  });

  return app;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderPage(list, dbOk) {
  const items = list.length
    ? list.map((n) => `<li>${escapeHtml(n.text)} <small>${new Date(n.createdAt).toLocaleString()}</small></li>`).join('')
    : '<li><em>No notes yet. Add the first one!</em></li>';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Notes App</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 640px; margin: 40px auto; padding: 0 16px; background: #f8fafc; color: #1e293b; }
  h1 { margin-bottom: 4px; }
  .status { font-size: 14px; color: ${dbOk ? '#15803d' : '#b91c1c'}; }
  form { display: flex; gap: 8px; margin: 24px 0; }
  input { flex: 1; padding: 10px; font-size: 16px; border: 1px solid #cbd5e1; border-radius: 8px; }
  button { padding: 10px 18px; font-size: 16px; background: #2563eb; color: #fff; border: 0; border-radius: 8px; cursor: pointer; }
  ul { list-style: none; padding: 0; }
  li { background: #fff; padding: 12px 14px; border-radius: 8px; margin-bottom: 8px; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
  li small { color: #64748b; float: right; }
  footer { margin-top: 32px; font-size: 13px; color: #64748b; }
</style>
</head>
<body>
  <h1>📝 Notes App</h1>
  <div class="status">MongoDB: ${dbOk ? 'connected ✔' : 'not connected ✘'}</div>
  <form method="post" action="/notes">
    <input name="text" placeholder="Write a note..." maxlength="200" required>
    <button>Add</button>
  </form>
    <h3>Total notes: ${list.length}</h3>
  <ul>${items}</ul>

  <footer>Notes App v${escapeHtml(APP_VERSION)} · served by container ${escapeHtml(os.hostname())}</footer>
</body>
</html>`;
}

module.exports = { createApp };
