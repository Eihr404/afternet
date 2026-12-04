import { Request, Response, NextFunction } from 'express';
import { verifyToken, TokenPayload } from './auth/jwt';

export interface AuthenticatedRequest extends Request {
  user: TokenPayload;
}

/**
 * Express middleware factory that validates a Bearer JWT from the Authorization header.
 * Attaches the decoded payload to req.user and calls next() on success.
 * Returns 401 on missing, malformed, or expired tokens.
 *
 * @param secret - The JWT signing secret to verify against.
 */
export function requireAuth(secret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authorization header missing or malformed.' });
      return;
    }

    const token = authHeader.slice(7);

    try {
      const payload = verifyToken(token, secret);
      (req as AuthenticatedRequest).user = payload;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired token.' });
    }
  };
}
