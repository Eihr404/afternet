import { Router, Request, Response } from 'express';
import { UserService } from '@afternet/core';
import { db } from '../db';

export function createAuthRouter(userService: UserService): Router {
  const router = Router();

  // POST /api/register
  router.post('/register', async (req: Request, res: Response): Promise<void> => {
    const { username, password } = req.body as { username?: string; password?: string };

    if (!username || !password) {
      res.status(400).json({ error: 'username and password are required' });
      return;
    }

    if (username.trim().length < 2 || username.trim().length > 32) {
      res.status(400).json({ error: 'username must be between 2 and 32 characters' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'password must be at least 6 characters' });
      return;
    }

    try {
      await userService.register(username.trim(), password);
      res.status(201).json({ message: 'User registered successfully' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      if (message.includes('already exists')) {
        res.status(409).json({ error: 'Username already taken' });
      } else {
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  });

  // POST /api/login
  router.post('/login', async (req: Request, res: Response): Promise<void> => {
    const { username, password } = req.body as { username?: string; password?: string };

    if (!username || !password) {
      res.status(400).json({ error: 'username and password are required' });
      return;
    }

    try {
      const token = await userService.login(username.trim(), password);
      res.status(200).json({ token });
    } catch {
      res.status(401).json({ error: 'Invalid username or password' });
    }
  });

  return router;
}
