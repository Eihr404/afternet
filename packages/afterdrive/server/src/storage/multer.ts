import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { existsSync, mkdirSync } from 'fs';

// uploads/ directory at the workspace root (two levels up from server/)
const uploadsDir = path.resolve(process.cwd(), 'uploads');

// Ensure the uploads directory exists at startup
if (!existsSync(uploadsDir)) {
  mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, _file, cb) => {
    // Use UUID v4 as the disk filename — no extension, no original name
    // This prevents path traversal attacks and name collisions
    cb(null, uuidv4());
  },
});

/**
 * Multer upload middleware.
 * File size limit is read from MAX_FILE_SIZE env var (default: 50 MB).
 * Only accepts single-file uploads via the 'file' field name.
 */
export const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE ?? '52428800', 10),
  },
});
