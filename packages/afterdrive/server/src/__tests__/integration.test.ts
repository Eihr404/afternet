import express from 'express';
import request from 'supertest';
import Database from 'better-sqlite3';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { UserService } from '@afternet/core';
import { runMigrations } from '../db/migrations';
import { createAuthRouter } from '../routes/auth';
import { createFilesRouter } from '../routes/files';

jest.setTimeout(15000);

const JWT_SECRET = 'test-secret-integration-afterdrive-32ch!';

// Use a stable temp dir for the mocked multer uploads
const TEST_UPLOADS_DIR = path.join(os.tmpdir(), 'afterdrive-test-mock');

// Mock the multer module to write to a temp dir instead of process.cwd()/uploads
jest.mock('../storage/multer', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const multer = require('multer');
  const uploadsDir = path.join(os.tmpdir(), 'afterdrive-test-mock');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req: any, _file: any, cb: any) => cb(null, uploadsDir),
    filename: (_req: any, _file: any, cb: any) => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      cb(null, require('crypto').randomUUID());
    },
  });

  return {
    upload: multer({ storage, limits: { fileSize: 52428800 } }),
  };
});

function createTestApp() {
  const db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  const userService = new UserService(db, JWT_SECRET);
  runMigrations(db);
  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuthRouter(userService));
  app.use('/api/files', createFilesRouter(db, JWT_SECRET));
  return { app, db };
}

afterAll(() => {
  // Clean up any files written during upload tests
  if (fs.existsSync(TEST_UPLOADS_DIR)) {
    fs.readdirSync(TEST_UPLOADS_DIR).forEach(f =>
      fs.unlinkSync(path.join(TEST_UPLOADS_DIR, f))
    );
  }
});

describe('AfterDrive — Integration', () => {
  let app: ReturnType<typeof express>;

  beforeEach(() => {
    const setup = createTestApp();
    app = setup.app;
  });

  describe('Registration', () => {
    it('registers a new user and returns 201', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'alice', password: 'secret123' });
      expect(res.status).toBe(201);
    });

    it('returns 409 for duplicate username', async () => {
      await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
      const res = await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret456' });
      expect(res.status).toBe(409);
    });
  });

  describe('Login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
    });

    it('returns 200 and a token on valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
    });

    it('returns 401 on wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'wrong' });
      expect(res.status).toBe(401);
    });
  });

  describe('File routes — authentication', () => {
    it('returns 401 on GET /api/files without token', async () => {
      const res = await request(app).get('/api/files');
      expect(res.status).toBe(401);
    });

    it('returns 401 on GET /api/files/:id without token', async () => {
      const res = await request(app).get('/api/files/1');
      expect(res.status).toBe(401);
    });

    it('returns 401 on POST /api/files without token', async () => {
      const res = await request(app).post('/api/files');
      expect(res.status).toBe(401);
    });
  });

  describe('File listing — authenticated', () => {
    it('returns empty file list for a new user', async () => {
      await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
      const loginRes = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
      const token = loginRes.body.token as string;
      const res = await request(app).get('/api/files').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.files).toEqual([]);
    });
  });

  describe('File upload — authenticated', () => {
    it('uploads a file and returns metadata', async () => {
      await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
      const loginRes = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
      const token = loginRes.body.token as string;

      const res = await request(app)
        .post('/api/files')
        .set('Authorization', `Bearer ${token}`)
        .attach('file', Buffer.from('test file content'), 'test.txt');

      expect(res.status).toBe(201);
      expect(res.body.file).toBeDefined();
      expect(res.body.file.original_name).toBe('test.txt');
      expect(res.body.file.uploader).toBe('alice');
    });
  });
});
