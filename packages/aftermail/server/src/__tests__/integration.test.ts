import express from 'express';
import request from 'supertest';
import Database from 'better-sqlite3';
import { UserService } from '@afternet/core';
import { runMigrations } from '../db/migrations';
import { createAuthRouter } from '../routes/auth';
import { createUsersRouter } from '../routes/users';
import { createMessagesRouter } from '../routes/messages';

jest.setTimeout(15000);

// The auth route module imports `{ db }` from '../db' as a singleton.
// Mock the module so it exports a getter that returns the per-test in-memory DB.
// We override this in createTestApp() after each beforeEach.
let _sharedDb: ReturnType<typeof Database> | null = null;

jest.mock('../db', () => ({
  get db() {
    return _sharedDb;
  },
}));

const JWT_SECRET = 'test-secret-integration-aftermail-32ch!!';

function createTestApp() {
  const db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  // Wire the singleton mock to this in-memory instance
  _sharedDb = db;
  // UserService constructor runs the users migration
  const userService = new UserService(db, JWT_SECRET);
  // Run AfterMail-specific migrations (messages table)
  runMigrations(db);
  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuthRouter(userService));
  app.use('/api/users', createUsersRouter(userService, JWT_SECRET));
  app.use('/api/messages', createMessagesRouter(db, JWT_SECRET));
  return { app, db };
}

describe('AfterMail — Integration', () => {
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

    it('returns 400 when password is missing', async () => {
      const res = await request(app).post('/api/auth/register').send({ username: 'alice' });
      expect(res.status).toBe(400);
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
      expect(res.body.token.length).toBeGreaterThan(10);
    });

    it('returns 401 on wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'wrongpass' });
      expect(res.status).toBe(401);
    });

    it('returns 401 for unknown user', async () => {
      const res = await request(app).post('/api/auth/login').send({ username: 'nobody', password: 'secret123' });
      expect(res.status).toBe(401);
    });
  });

  describe('Authentication middleware', () => {
    it('returns 401 on GET /api/users without token', async () => {
      const res = await request(app).get('/api/users');
      expect(res.status).toBe(401);
    });

    it('returns 200 and user list with valid token', async () => {
      await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
      const loginRes = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
      const token = loginRes.body.token as string;
      const res = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.users)).toBe(true);
    });
  });

  describe('Messages', () => {
    it('returns 401 on GET /api/messages/alice without token', async () => {
      const res = await request(app).get('/api/messages/alice');
      expect(res.status).toBe(401);
    });

    it('returns empty message history for a new conversation', async () => {
      await request(app).post('/api/auth/register').send({ username: 'alice', password: 'secret123' });
      await request(app).post('/api/auth/register').send({ username: 'bob', password: 'secret456' });
      const loginRes = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'secret123' });
      const token = loginRes.body.token as string;
      const res = await request(app).get('/api/messages/bob').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.messages).toEqual([]);
    });
  });
});
