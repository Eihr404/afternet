import fc from 'fast-check';
import { hashPassword, verifyPassword } from '../hash';

// Increase timeout for bcrypt operations
jest.setTimeout(30000);

describe('hashPassword / verifyPassword', () => {
  describe('Property 1: round-trip — any password verifies against its own hash', () => {
    it('verifyPassword(plaintext, hashPassword(plaintext)) === true', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 72 }),
          async (plaintext) => {
            const hash = await hashPassword(plaintext, 4); // rounds=4 for speed
            const result = await verifyPassword(plaintext, hash);
            expect(result).toBe(true);
          }
        ),
        { numRuns: 5 }
      );
    });
  });

  describe('Property 2: wrong password does not verify', () => {
    it('verifyPassword(A, hashPassword(B)) === false when A !== B', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 72 }),
          fc.string({ minLength: 1, maxLength: 72 }),
          async (a, b) => {
            fc.pre(a !== b);
            const hash = await hashPassword(b, 4);
            const result = await verifyPassword(a, hash);
            expect(result).toBe(false);
          }
        ),
        { numRuns: 5 }
      );
    });
  });

  describe('Unit tests', () => {
    it('produces a bcrypt hash string starting with $2b$', async () => {
      const hash = await hashPassword('test-password', 4);
      expect(hash).toMatch(/^\$2b\$/);
    });

    it('two hashes of the same password are different (salted)', async () => {
      const hash1 = await hashPassword('same-password', 4);
      const hash2 = await hashPassword('same-password', 4);
      expect(hash1).not.toBe(hash2);
    });
  });
});
