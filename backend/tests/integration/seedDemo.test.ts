import { prisma } from '../../src/config/prisma';
import { PrismaEventRepository } from '../../src/repositories/event.repository';
import { seedDemo } from '../../src/scripts/seedDemo';

describe('seedDemo', () => {
  const eventRepository = new PrismaEventRepository(prisma);
  const fixedNow = new Date('2026-06-01T12:00:00.000Z');

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should seed upcoming/past events, demo users, and confirmed/checked-in/cancelled bookings idempotently', async () => {
    const firstRun = await seedDemo(eventRepository, fixedNow);

    expect(firstRun.length).toBeGreaterThanOrEqual(4);
    expect(firstRun.some((event) => event.dateTime > fixedNow)).toBe(true);
    expect(firstRun.some((event) => event.dateTime < fixedNow)).toBe(true);

    const demoUsersCount = await prisma.user.count({ where: { role: 'USER' } });
    expect(demoUsersCount).toBeGreaterThanOrEqual(3);

    const bookings = await prisma.booking.findMany();
    expect(bookings.length).toBeGreaterThanOrEqual(4);
    expect(bookings.some((b) => b.status === 'CONFIRMED' && b.checkedInAt !== null)).toBe(true);
    expect(bookings.some((b) => b.status === 'CONFIRMED' && b.checkedInAt === null)).toBe(true);
    expect(bookings.some((b) => b.status === 'CANCELLED')).toBe(true);

    const secondRun = await seedDemo(eventRepository, fixedNow);
    expect(secondRun).toHaveLength(firstRun.length);

    expect(await prisma.event.count()).toBe(firstRun.length);
    expect(await prisma.user.count({ where: { role: 'USER' } })).toBe(demoUsersCount);
    expect(await prisma.booking.count()).toBe(bookings.length);
  });
});
