import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';

describe('POST /api/auth/register', () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should register a new user, default role to USER, and omit passwordHash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(Number),
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect(response.body).not.toHaveProperty('passwordHash');

    const dbUser = await prisma.user.findUnique({
      where: { email: 'alice@example.com' },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser?.passwordHash).not.toBe('Password123!');
  });

  it('should return 403 if role ADMIN is requested during public registration', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'Password123!',
      role: 'ADMIN',
    });

    expect(response.status).toBe(403);
    expect(response.body.message).toMatch(/admin/i);

    const dbUser = await prisma.user.findUnique({
      where: { email: 'mallory@example.com' },
    });
    expect(dbUser).toBeNull();
  });

  it('should return 400 when name is missing or blank', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '   ',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBeTruthy();
  });

  it('should return 400 when email is invalid', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'not-an-email',
      password: 'Password123!',
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBeTruthy();
  });

  it('should return 400 when password is shorter than 8 characters', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'short',
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBeTruthy();
  });

  it('should return 409 when email is already registered', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const duplicate = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toMatch(/already/i);
  });
});
