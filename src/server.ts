import { createApp } from './app';
import { env } from './config/env';
import { pool } from './config/postgres';
import { buildContainer } from './container';

const app = createApp(buildContainer());

const server = app.listen(env.PORT, () => {
  console.log(`Chat backend listening on http://localhost:${env.PORT} [${env.NODE_ENV}]`);
});

function shutdown(signal: string): void {
  console.log(`${signal} received, shutting down...`);
  server.close(() => {
    pool
      .end()
      .catch((err: unknown) => console.error('Error closing PostgreSQL pool', err))
      .finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
