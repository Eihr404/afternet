import { DB } from '@afternet/core';

/**
 * Runs AfterMail-specific migrations.
 * The users table is managed by Core's UserService, so we only create the messages table here.
 */
export function runMigrations(db: DB): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      sender     TEXT    NOT NULL,
      recipient  TEXT    NOT NULL,
      body       TEXT    NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conversation
      ON messages (sender, recipient, created_at);
  `);
}
