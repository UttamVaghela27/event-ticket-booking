import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Role, User } from '@prisma/client';
import { env } from '../config/env';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import { IUserRepository } from '../repositories/user.repository';

const SALT_ROUNDS = 10;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: Role;
}

export interface TokenConfig {
  secret: string;
  expiresIn: jwt.SignOptions['expiresIn'];
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

/**
 * Authentication business logic (registration, credentials, tokens).
 */
export class AuthService {
  private readonly tokenConfig: TokenConfig;

  constructor(
    private readonly userRepository: IUserRepository,
    tokenConfig?: Partial<TokenConfig>,
  ) {
    this.tokenConfig = {
      secret: tokenConfig?.secret ?? env.JWT_SECRET,
      expiresIn:
        tokenConfig?.expiresIn ?? (env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn']),
    };
  }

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

  async login(input: LoginInput): Promise<LoginResult> {
    const user = await this.userRepository.findByEmail(input.email);
    const isPasswordValid = user
      ? await bcrypt.compare(input.password, user.passwordHash)
      : false;

    if (!user || !isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user),
    };
  }

  private signToken(user: User): string {
    const payload: AuthTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, this.tokenConfig.secret, {
      expiresIn: this.tokenConfig.expiresIn,
    });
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
