import app from './app';
import { env } from './config/env';
import { bootstrapDatabase } from './scripts/bootstrap';

async function startServer(): Promise<void> {
  await bootstrapDatabase();
  app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
