import jwt from 'jsonwebtoken';

export interface TokenPayload {
  sub: string;
  iat?: number;
  exp?: number;
}

/**
 * Signs a JWT token.
 * @param payload - Object containing at minimum `{ sub: string }`.
 * @param secret - The signing secret.
 * @param expiresIn - Token lifetime (default: '7d').
 * @returns A signed JWT string.
 */
export function signToken(
  payload: TokenPayload,
  secret: string,
  expiresIn: string = '7d'
): string {
  return jwt.sign({ sub: payload.sub }, secret, { expiresIn } as jwt.SignOptions);
}

/**
 * Verifies a JWT token and returns the decoded payload.
 * @param token - The JWT string to verify.
 * @param secret - The signing secret.
 * @returns The decoded TokenPayload.
 * @throws JsonWebTokenError or TokenExpiredError if invalid.
 */
export function verifyToken(token: string, secret: string): TokenPayload {
  const decoded = jwt.verify(token, secret) as jwt.JwtPayload;
  return {
    sub: decoded.sub as string,
    iat: decoded.iat,
    exp: decoded.exp,
  };
}
