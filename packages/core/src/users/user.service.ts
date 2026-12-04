import { DB } from '../db';
import { hashPassword, verifyPassword } from '../auth/hash';
import { signToken } from '../auth/jwt';
import { runMigrations, insertUser, findUserByUsername, findUserById, listAllUsers } from './user.model';

export class UserService {
  constructor(private db: DB, private jwtSecret: string) {
    runMigrations(this.db);
  }

  /**
   * Registers a new user.
   * @throws if username already exists.
   */
  async register(username: string, password: string): Promise<void> {
    const existing = findUserByUsername(this.db, username);
    if (existing) {
      throw new Error('Username already exists');
    }
    const hash = await hashPassword(password);
    insertUser(this.db, username, hash);
  }

  /**
   * Logs in a user and returns a JWT.
   * @throws if username not found or password incorrect.
   */
  async login(username: string, password: string): Promise<string> {
    const user = findUserByUsername(this.db, username);
    if (!user) {
      throw new Error('Invalid username or password');
    }
    const valid = await verifyPassword(password, user.hash);
    if (!valid) {
      throw new Error('Invalid username or password');
    }
    return signToken({ sub: username }, this.jwtSecret);
  }

  findById(id: number) {
    return findUserById(this.db, id);
  }

  listUsers(): string[] {
    return listAllUsers(this.db);
  }
}
