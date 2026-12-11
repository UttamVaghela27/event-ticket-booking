import bcrypt from 'bcrypt';
import express, { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { authenticate, requireAdmin } from '../../src/middlewares/auth.middleware';
import { errorHandler } from '../../src/middlewares/error.middleware';

function createProtectedTestApp() {
  const testApp = express();
  testApp.use(express.json());

  testApp.get('/test/protected', authenticate, (req: Request, res: Response) => {
    res.status(200).json({ user: req.user });
  });

  testApp.get('/test/admin', authenticate, requireAdmin, (req: Request, res: Response) => {
    res.status(200).json({ user: req.user });
  });

  testApp.get('/test/admin-no-auth', requireAdmin, (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  testApp.use(errorHandler);
  return testApp;
}

describe('authenticate middleware', () => {
  const testApp = createProtectedTestApp();

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when Authorization header is missing', async () => {
    const response = await request(testApp).get('/test/protected');

    expect(response.status).toBe(401);
    expect(response.body.message).toBeTruthy();
  });

  it('should return 401 when Authorization header is not a Bearer token', async () => {
    const response = await request(testApp)
      .get('/test/protected')
      .set('Authorization', 'Basic abc123');

    expect(response.status).toBe(401);
  });

  it('should return 401 when token is invalid or expired', async () => {
    const invalidResponse = await request(testApp)
      .get('/test/protected')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidResponse.status).toBe(401);

    const expiredToken = jwt.sign(
      { userId: 1, email: 'alice@example.com', role: 'USER' },
      process.env.JWT_SECRET!,
      { expiresIn: -10 },
    );
    const expiredResponse = await request(testApp)
      .get('/test/protected')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredResponse.status).toBe(401);
  });

  it('should attach user to request and allow access with a valid JWT from login', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const response = await request(testApp)
      .get('/test/protected')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      userId: reg.body.id,
      email: 'alice@example.com',
      role: 'USER',
    });
  });
});

describe('requireAdmin middleware', () => {
  const testApp = createProtectedTestApp();

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 403 when authenticated user does not have ADMIN role', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const response = await request(testApp)
      .get('/test/admin')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(403);
    expect(response.body.message).toMatch(/admin/i);
  });

  it('should return 401 when req.user is missing', async () => {
    const response = await request(testApp).get('/test/admin-no-auth');

    expect(response.status).toBe(401);
  });

  it('should allow access when authenticated user has ADMIN role', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash,
        role: 'ADMIN',
      },
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'AdminPass123!',
    });

    const response = await request(testApp)
      .get('/test/admin')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      userId: admin.id,
      email: 'admin@example.com',
      role: 'ADMIN',
    });
  });
});
