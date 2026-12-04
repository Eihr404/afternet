import { DB } from '@afternet/core';

/**
 * Runs AfterDrive-specific migrations.
 * The users table is managed by Core's UserService, so we only create the files table here.
 */
export function runMigrations(db: DB): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS files (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      original_name TEXT    NOT NULL,
      disk_name     TEXT    NOT NULL UNIQUE,
      uploader      TEXT    NOT NULL,
      size          INTEGER NOT NULL,
      mime_type     TEXT,
      created_at    INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);
}
