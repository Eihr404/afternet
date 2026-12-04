import { Request, Response, NextFunction } from 'express';
import { requireAuth } from '../middleware';
import { signToken } from '../auth/jwt';

const SECRET = 'middleware-test-secret-12345678';

function makeReq(authHeader?: string): Partial<Request> {
  return {
    headers: authHeader ? { authorization: authHeader } : {},
  };
}

function makeRes(): any {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('requireAuth middleware', () => {
  const middleware = requireAuth(SECRET);

  it('returns 401 when Authorization header is absent', () => {
    const req = makeReq() as Request;
    const res = makeRes() as Response;
    const next = jest.fn() as NextFunction;

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when Authorization header lacks Bearer prefix', () => {
    const req = makeReq('Basic sometoken') as Request;
    const res = makeRes() as Response;
    const next = jest.fn() as NextFunction;

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when token is invalid', () => {
    const req = makeReq('Bearer invalid.jwt.token') as Request;
    const res = makeRes() as Response;
    const next = jest.fn() as NextFunction;

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('calls next() and attaches user when token is valid', () => {
    const token = signToken({ sub: 'test-user' }, SECRET);
    const req = makeReq(`Bearer ${token}`) as Request;
    const res = makeRes() as Response;
    const next = jest.fn() as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect((req as any).user).toBeDefined();
    expect((req as any).user.sub).toBe('test-user');
  });
});
