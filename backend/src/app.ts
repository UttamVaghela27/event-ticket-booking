import express, { Express } from 'express';
import { prisma } from './config/prisma';
import { AdminController } from './controllers/admin.controller';
import { AuthController } from './controllers/auth.controller';
import { BookingController } from './controllers/booking.controller';
import { EventController } from './controllers/event.controller';
import { HealthController } from './controllers/health.controller';
import { TicketController } from './controllers/ticket.controller';
import { corsMiddleware } from './middlewares/cors.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { PrismaAdminRepository } from './repositories/admin.repository';
import { PrismaBookingRepository } from './repositories/booking.repository';
import { PrismaEventRepository } from './repositories/event.repository';
import { PrismaHealthRepository } from './repositories/health.repository';
import { PrismaTicketRepository } from './repositories/ticket.repository';
import { PrismaUserRepository } from './repositories/user.repository';
import { createAdminRouter } from './routes/admin.routes';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingRouter } from './routes/booking.routes';
import { createEventRouter } from './routes/event.routes';
import { createHealthRouter } from './routes/health.routes';
import { createTicketRouter } from './routes/ticket.routes';
import { AdminService } from './services/admin.service';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { EventService } from './services/event.service';
import { HealthService } from './services/health.service';
import { TicketService } from './services/ticket.service';
import { IClock, SystemClock } from './utils/clock';

export interface AppOptions {
  clock?: IClock;
}

/**
 * Builds and configures the Express application without binding to a port,
 * allowing Supertest to test routes directly.
 */
export function createApp(options: AppOptions = {}): Express {
  const app = express();
  app.use(corsMiddleware());
  app.use(express.json());

  const clock = options.clock ?? new SystemClock();

  // Wire layered dependencies: repository -> service -> controller -> routes
  const healthRepository = new PrismaHealthRepository(prisma);
  const healthService = new HealthService(healthRepository);
  const healthController = new HealthController(healthService);

  const userRepository = new PrismaUserRepository(prisma);
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  const eventRepository = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepository, clock);
  const eventController = new EventController(eventService);

  const bookingRepository = new PrismaBookingRepository(prisma);
  const bookingService = new BookingService(bookingRepository, clock);
  const bookingController = new BookingController(bookingService);

  const ticketRepository = new PrismaTicketRepository(prisma);
  const ticketService = new TicketService(ticketRepository, clock);
  const ticketController = new TicketController(ticketService);

  const adminRepository = new PrismaAdminRepository(prisma);
  const adminService = new AdminService(adminRepository);
  const adminController = new AdminController(adminService);

  app.use('/health', createHealthRouter(healthController));
  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, bookingController));
  app.use('/api/bookings', createBookingRouter(bookingController));
  app.use('/api/tickets', createTicketRouter(ticketController));
  app.use('/api/admin', createAdminRouter(adminController));

  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
