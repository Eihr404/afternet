import { Router, Request, Response } from 'express';
import { requireAuth, AuthenticatedRequest, DB } from '@afternet/core';

interface Message {
  id: number;
  sender: string;
  recipient: string;
  body: string;
  created_at: number;
}

export function createMessagesRouter(db: DB, jwtSecret: string): Router {
  const router = Router();

  // GET /api/messages/:peer — returns message history between authenticated user and :peer
  router.get('/:peer', requireAuth(jwtSecret), (req: Request, res: Response): void => {
    const me = (req as AuthenticatedRequest).user.sub;
    const peer = req.params.peer;

    if (!peer) {
      res.status(400).json({ error: 'peer parameter is required' });
      return;
    }

    const stmt = db.prepare(`
      SELECT id, sender, recipient, body, created_at
      FROM messages
      WHERE (sender = ? AND recipient = ?)
         OR (sender = ? AND recipient = ?)
      ORDER BY created_at ASC
    `);

    const messages = stmt.all(me, peer, peer, me) as Message[];
    res.json({ messages });
  });

  return router;
}
