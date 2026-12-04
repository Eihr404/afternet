import bcrypt from 'bcrypt';

const DEFAULT_ROUNDS = 10;

/**
 * Hashes a plaintext password using bcrypt.
 * @param plaintext - The raw password string to hash.
 * @param rounds - The bcrypt work factor (default: 10).
 * @returns A bcrypt hash string.
 */
export async function hashPassword(
  plaintext: string,
  rounds: number = DEFAULT_ROUNDS
): Promise<string> {
  return bcrypt.hash(plaintext, rounds);
}

/**
 * Verifies a plaintext password against a bcrypt hash.
 * @param plaintext - The raw password string to check.
 * @param hash - The stored bcrypt hash to compare against.
 * @returns true if the password matches, false otherwise.
 */
export async function verifyPassword(
  plaintext: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plaintext, hash);
}
