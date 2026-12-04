import { Router, Request, Response } from 'express';
import { requireAuth, AuthenticatedRequest, UserService } from '@afternet/core';

export function createUsersRouter(userService: UserService, jwtSecret: string): Router {
  const router = Router();

  // GET /api/users — returns list of all registered usernames
  router.get('/', requireAuth(jwtSecret), (req: Request, res: Response): void => {
    const authReq = req as AuthenticatedRequest;
    const users = userService.listUsers();
    // Exclude the requesting user from the list so they see only peers
    const peers = users.filter(u => u !== authReq.user.sub);
    res.json({ users: peers });
  });

  return router;
}
