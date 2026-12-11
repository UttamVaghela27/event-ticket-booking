import bcrypt from 'bcrypt';
import { Role, User } from '@prisma/client';
import { ConflictError } from '../errors/AppError';
import { IUserRepository } from '../repositories/user.repository';

const SALT_ROUNDS = 10;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

/**
 * Authentication business logic (registration, credentials, tokens).
 */
export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const created = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER',
    });

    return this.toPublicUser(created);
  }

  /**
   * Strips sensitive persistence fields (such as passwordHash) before returning user data.
   */
  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }
}
