export interface CoreConfig {
  jwtSecret: string;
  bcryptRounds: number;
  aftermailPort: number;
  afterdrivePort: number;
  maxFileSize: number;
}

/**
 * Reads configuration from environment variables.
 * Throws if JWT_SECRET is not set — the application must not start without it.
 */
export function getConfig(): CoreConfig {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required but not set.');
  }

  return {
    jwtSecret,
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS ?? '10', 10),
    aftermailPort: parseInt(process.env.AFTERMAIL_PORT ?? '3001', 10),
    afterdrivePort: parseInt(process.env.AFTERDRIVE_PORT ?? '3002', 10),
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE ?? '52428800', 10),
  };
}
