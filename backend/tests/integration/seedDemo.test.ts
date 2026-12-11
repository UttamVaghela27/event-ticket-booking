import { prisma } from '../../src/config/prisma';
import { PrismaEventRepository } from '../../src/repositories/event.repository';
import { seedDemo } from '../../src/scripts/seedDemo';

describe('seedDemo', () => {
  const eventRepository = new PrismaEventRepository(prisma);
  const fixedNow = new Date('2026-06-01T12:00:00.000Z');

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should seed upcoming events across categories and at least one past event idempotently', async () => {
    const firstRun = await seedDemo(eventRepository, fixedNow);

    expect(firstRun.length).toBeGreaterThanOrEqual(4);
    expect(firstRun.some((event) => event.dateTime > fixedNow)).toBe(true);
    expect(firstRun.some((event) => event.dateTime < fixedNow)).toBe(true);

    const secondRun = await seedDemo(eventRepository, fixedNow);
    expect(secondRun).toHaveLength(firstRun.length);

    const countInDb = await prisma.event.count();
    expect(countInDb).toBe(firstRun.length);
  });
});
