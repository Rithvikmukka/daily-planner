const sqlite3 = require('sqlite3').verbose();

// Single DB file
const db = new sqlite3.Database('./planner.db');

db.serialize(() => {
  // Projects table
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'active'
    )
  `);

  // Tasks table
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      project_id INTEGER,
      date TEXT NOT NULL,
      completed INTEGER DEFAULT 0,
      is_focus INTEGER DEFAULT 0,
      device_id TEXT,
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY(project_id) REFERENCES projects(id)
    )
  `);

  // Daily notes table
  db.run(`
    CREATE TABLE IF NOT EXISTS days (
      date TEXT PRIMARY KEY,
      note TEXT
    )
  `);
});

module.exports = db;
