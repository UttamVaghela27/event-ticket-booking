import bcrypt from 'bcrypt';
import { Role, User } from '@prisma/client';

const BCRYPT_SALT_ROUNDS = 10;

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

/**
 * Hashes a plaintext password using bcrypt.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

/**
 * Compares a plaintext password against a stored bcrypt hash.
 */
export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

/**
 * Strips sensitive persistence fields (such as passwordHash) before returning user data.
 */
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
