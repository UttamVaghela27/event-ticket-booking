import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../src/services/auth.service';
import { IUserRepository } from '../../src/repositories/user.repository';
import { ConflictError, UnauthorizedError } from '../../src/errors/AppError';

describe('AuthService - register', () => {
  let mockUserRepository: jest.Mocked<IUserRepository>;
  let authService: AuthService;

  beforeEach(() => {
    mockUserRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };
    authService = new AuthService(mockUserRepository);
  });

  it('should hash password, default role to USER, and return user without passwordHash', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockImplementation(async (data) => ({
      id: 1,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role ?? 'USER',
    }));

    const result = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('alice@example.com');
    expect(mockUserRepository.create).toHaveBeenCalledTimes(1);

    const createArg = mockUserRepository.create.mock.calls[0][0];
    expect(createArg.passwordHash).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', createArg.passwordHash)).toBe(true);
    expect(createArg.role).toBe('USER');

    expect(result).toEqual({
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('should throw ConflictError when email is already registered', async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 1,
      name: 'Existing User',
      email: 'alice@example.com',
      passwordHash: 'hashed',
      role: 'USER',
    });

    await expect(
      authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictError);

    expect(mockUserRepository.create).not.toHaveBeenCalled();
  });
});

describe('AuthService - login', () => {
  let mockUserRepository: jest.Mocked<IUserRepository>;
  let authService: AuthService;

  beforeEach(() => {
    mockUserRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };
    authService = new AuthService(mockUserRepository);
  });

  it('should return a 1-day JWT and public user when credentials are valid', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 7,
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash,
      role: 'USER',
    });

    const result = await authService.login({
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(result.user).toEqual({
      id: 7,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(typeof result.token).toBe('string');

    const decoded = jwt.verify(result.token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    expect(decoded.userId).toBe(7);
    expect(decoded.email).toBe('alice@example.com');
    expect(decoded.role).toBe('USER');
    expect(decoded.exp! - decoded.iat!).toBe(86400);
  });

  it('should throw UnauthorizedError with generic message when user is not found', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    await expect(
      authService.login({
        email: 'missing@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow(new UnauthorizedError('Invalid credentials'));
  });

  it('should throw UnauthorizedError with generic message when password does not match', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    mockUserRepository.findByEmail.mockResolvedValue({
      id: 7,
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash,
      role: 'USER',
    });

    await expect(
      authService.login({
        email: 'alice@example.com',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow(new UnauthorizedError('Invalid credentials'));
  });
});
