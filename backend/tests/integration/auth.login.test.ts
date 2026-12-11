import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();

    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 200 with a 1-day JWT and public user on valid credentials', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: expect.any(Number),
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(typeof response.body.token).toBe('string');

    const decoded = jwt.verify(
      response.body.token,
      process.env.JWT_SECRET!,
    ) as jwt.JwtPayload;
    expect(decoded.userId).toBe(response.body.user.id);
    expect(decoded.email).toBe('alice@example.com');
    expect(decoded.role).toBe('USER');
    expect(decoded.exp! - decoded.iat!).toBe(86400);
  });

  it('should return 401 with generic "Invalid credentials" for unknown email', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid credentials');
  });

  it('should return 401 with generic "Invalid credentials" for wrong password', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword!',
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid credentials');
  });

  it('should return 400 when email is invalid or password is missing', async () => {
    const badEmail = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: 'Password123!',
    });
    expect(badEmail.status).toBe(400);

    const missingPassword = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
    });
    expect(missingPassword.status).toBe(400);
  });
});
