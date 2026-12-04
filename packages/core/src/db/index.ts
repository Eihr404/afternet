import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

export type DB = Database.Database;

/**
 * Opens a SQLite database in WAL mode.
 * Creates parent directories if they don't exist.
 * @param path - Absolute path to the .db file (e.g., 'data/aftermail.db').
 * @returns A better-sqlite3 Database instance.
 */
export function createDatabase(path: string): DB {
  const dir = dirname(path);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  
  return db;
}
