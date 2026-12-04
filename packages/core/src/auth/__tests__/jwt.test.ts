import fc from 'fast-check';
import { signToken, verifyToken } from '../jwt';

describe('signToken / verifyToken', () => {
  describe('Property 3: round-trip — sub is preserved through sign/verify', () => {
    it('verifyToken(signToken(payload, secret), secret).sub === payload.sub', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }),
          fc.string({ minLength: 8, maxLength: 64 }),
          (sub, secret) => {
            const token = signToken({ sub }, secret);
            const decoded = verifyToken(token, secret);
            expect(decoded.sub).toBe(sub);
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  describe('Property 4: tampered JWT is rejected', () => {
    it('mutating one character in the JWT causes verifyToken to throw', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }),
          fc.string({ minLength: 8, maxLength: 32 }),
          (sub, secret) => {
            const token = signToken({ sub }, secret);
            const tampered = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
            expect(() => verifyToken(tampered, secret)).toThrow();
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  describe('Property 5: wrong secret is rejected', () => {
    it('a JWT signed with S1 throws when verified with S2 != S1', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }),
          fc.string({ minLength: 8, maxLength: 32 }),
          fc.string({ minLength: 8, maxLength: 32 }),
          (sub, s1, s2) => {
            fc.pre(s1 !== s2);
            const token = signToken({ sub }, s1);
            expect(() => verifyToken(token, s2)).toThrow();
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  describe('Unit tests', () => {
    const secret = 'test-secret-12345678';

    it('signToken returns a string with two dots (JWT format)', () => {
      const token = signToken({ sub: 'user1' }, secret);
      const parts = token.split('.');
      expect(parts).toHaveLength(3);
    });

    it('verifyToken throws on completely invalid token', () => {
      expect(() => verifyToken('not.a.token', secret)).toThrow();
    });

    it('verifyToken throws on expired token', () => {
      const token = signToken({ sub: 'user1' }, secret, '0s');
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          expect(() => verifyToken(token, secret)).toThrow();
          resolve();
        }, 100);
      });
    });
  });
});
