import { createDatabase, DB } from '@afternet/core';
import path from 'path';

// Open the AfterMail database using Core's createDatabase
// The Core function already handles WAL mode and directory creation
const dbPath = path.resolve(process.cwd(), 'data', 'aftermail.db');
export const db: DB = createDatabase(dbPath);
