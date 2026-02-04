const fs = require('fs');
const https = require('https');
const express = require('express');
const cors = require('cors');
const bonjour = require('bonjour')();
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static('client'));

// -------------------- Device Middleware --------------------
// Only enforce X-Device-ID on API routes
app.use('/api', (req, res, next) => {
  const deviceId = req.headers['x-device-id'];
  if (!deviceId) {
    return res.status(400).json({ error: 'Missing X-Device-ID header' });
  }
  req.deviceId = deviceId;
  next();
});

// -------------------- UUID Helper --------------------
function generateUUID() {
  return crypto.randomUUID();
}

// -------------------- API ROUTES --------------------

// Tasks
app.get('/api/tasks', (req, res) => {
  const date = req.query.date;
  db.all('SELECT * FROM tasks WHERE date = ?', [date], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/tasks', (req, res) => {
  const { id, title, date, project_id, is_focus } = req.body;
  const device_id = req.deviceId;
  
  // Use provided ID or generate new UUID
  const taskId = id || generateUUID();

  db.run(
    `INSERT INTO tasks (id, title, date, project_id, is_focus, device_id, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now','localtime'))`,
    [taskId, title, date, project_id || null, is_focus || 0, device_id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: taskId });
    }
  );
});

app.put('/api/tasks/:id', (req, res) => {
  const { completed, is_focus } = req.body;
  const device_id = req.deviceId;
  const id = req.params.id;

  db.run(
    `UPDATE tasks
     SET completed = COALESCE(?, completed),
         is_focus = COALESCE(?, is_focus),
         device_id = ?,
         updated_at = datetime('now','localtime')
     WHERE id = ?`,
    [completed, is_focus, device_id, id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

app.delete('/api/tasks/:id', (req, res) => {
  db.run(`DELETE FROM tasks WHERE id = ?`, [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

// Projects
app.get('/api/projects', (req, res) => {
  db.all('SELECT * FROM projects', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/projects', (req, res) => {
  const { id, name } = req.body;
  
  // Use provided ID or generate new UUID
  const projectId = id || generateUUID();
  
  db.run(
    `INSERT INTO projects (id, name) VALUES (?, ?)`,
    [projectId, name],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: projectId });
    }
  );
});

// Notes
app.get('/api/notes', (req, res) => {
  const date = req.query.date;
  db.get('SELECT * FROM days WHERE date = ?', [date], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row || {});
  });
});

app.post('/api/notes', (req, res) => {
  const { date, note } = req.body;
  const device_id = req.deviceId;

  db.run(
    `INSERT INTO days (date, note) VALUES (?, ?)
     ON CONFLICT(date) DO UPDATE SET note = excluded.note`,
    [date, note],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

// -------------------- HTTPS SERVER --------------------
const options = {
  key: fs.readFileSync('./key.pem'),
  cert: fs.readFileSync('./cert.pem')
};

const PORT = 3000;
https.createServer(options, app).listen(PORT, '0.0.0.0', () => {
  console.log(`✅ HTTPS Planner running on port ${PORT}`);
});

// -------------------- mDNS --------------------
bonjour.publish({
  name: 'Planner Server',
  type: 'https',
  protocol: 'tcp',
  port: PORT
});
console.log('📡 mDNS: planner server advertised');
