import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getLogger } from './logger.js';
import { config } from './config.js';

const app = new Hono();
const log = getLogger('server');

app.use(cors());

async function main() {
  const server = serve(
    {
      port: config.PORT,
      fetch: app.fetch,
    },
    (info) => {
      log.info(`server listening on http://localhost:${info.port}`);
    }
  );

  process.on('SIGINT', () => {
    server.close();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    server.close((err) => {
      if (err) {
        log.error(err);
        process.exit(1);
      }
      process.exit(0);
    });
  });
}

main();
