const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const db = new sqlite3.Database('./planner.db');

app.use(cors());
app.use(express.json());

// Serve frontend
app.use(express.static(path.join(__dirname, 'client')));

// Create table
db.run(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    date TEXT,
    completed INTEGER DEFAULT 0
  )
`);

// Get tasks
app.get('/tasks', (req, res) => {
  const { date } = req.query;
  db.all(
    'SELECT * FROM tasks WHERE date = ?',
    [date],
    (err, rows) => res.json(rows)
  );
});

// Add task
app.post('/tasks', (req, res) => {
  const { title, date } = req.body;
  db.run(
    'INSERT INTO tasks (title, date) VALUES (?, ?)',
    [title, date],
    () => res.json({ success: true })
  );
});

// Update task
app.put('/tasks/:id', (req, res) => {
  const { completed } = req.body;
  db.run(
    'UPDATE tasks SET completed = ? WHERE id = ?',
    [completed ? 1 : 0, req.params.id],
    () => res.json({ success: true })
  );
});

// Delete task
app.delete('/tasks/:id', (req, res) => {
  db.run(
    'DELETE FROM tasks WHERE id = ?',
    [req.params.id],
    () => res.json({ success: true })
  );
});

// IMPORTANT: listen on all interfaces
app.listen(3000, '0.0.0.0', () => {
  console.log('Planner server running on port 3000');
});
