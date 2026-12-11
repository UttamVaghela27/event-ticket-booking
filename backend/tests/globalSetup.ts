import { execSync } from 'child_process';
import path from 'path';

export default async function globalSetup(): Promise<void> {
  const backendRoot = path.resolve(__dirname, '..');

  execSync('npx prisma db push --skip-generate --accept-data-loss', {
    cwd: backendRoot,
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: 'file:./test.db',
    },
    stdio: 'pipe',
  });
}
