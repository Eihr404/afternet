import { DB } from '../db';

export interface User {
  id: number;
  username: string;
  hash: string;
  created_at: number;
}

export function runMigrations(db: DB): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      username   TEXT    NOT NULL UNIQUE,
      hash       TEXT    NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);
}

export function insertUser(db: DB, username: string, hash: string): void {
  const stmt = db.prepare('INSERT INTO users (username, hash) VALUES (?, ?)');
  stmt.run(username, hash);
}

export function findUserByUsername(db: DB, username: string): User | undefined {
  const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
  return stmt.get(username) as User | undefined;
}

export function findUserById(db: DB, id: number): User | undefined {
  const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
  return stmt.get(id) as User | undefined;
}

export function listAllUsers(db: DB): string[] {
  const stmt = db.prepare('SELECT username FROM users ORDER BY username');
  const rows = stmt.all() as { username: string }[];
  return rows.map(r => r.username);
}
