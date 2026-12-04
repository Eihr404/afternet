import { createDatabase, DB } from '@afternet/core';
import path from 'path';

// Open the AfterDrive database using Core's createDatabase
// The Core function already handles WAL mode and directory creation
const dbPath = path.resolve(process.cwd(), 'data', 'afterdrive.db');
export const db: DB = createDatabase(dbPath);
