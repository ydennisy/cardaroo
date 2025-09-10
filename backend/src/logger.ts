import { createRequire } from 'node:module';
import { pino } from 'pino';
import type { Logger, TransportSingleOptions } from 'pino';
import { config } from './config.js';

/**
 * Shared logger based on pino.
 *
 * The library is published as an ES module so it can be imported with
 * `import { getLogger } from '@uap/logger'`. Consumers using CommonJS should
 * rely on dynamic `import()` to load the module.
 *
 * `pino` itself is ESM-only. We use `createRequire` so that we can conditionally
 * load `pino-pretty` when available without turning the package into CommonJS.
 */
const require = createRequire(import.meta.url);

let transport: TransportSingleOptions | undefined = {
  target: 'pino/file',
  options: { destination: 2 },
};

if (config.LOG_PRETTY) {
  try {
    // `pino-pretty` is an optional dev dependency that prettifies log output.
    // It's resolved at runtime so production bundles don't need to include it.
    require.resolve('pino-pretty');
    transport = {
      target: 'pino-pretty',
      options: { colorize: true, destination: 2 },
    };
  } catch {
    // fall back to default stderr logging if pretty transport is missing
  }
}

const logger = pino({
  // LOG_LEVEL allows consumers to adjust verbosity (e.g. "debug" in dev).
  // Defaults to "info" so production builds are not overly noisy.
  level: config.LOG_LEVEL ?? 'info',
  transport,
});

function getLogger(name: string) {
  // Each consumer gets a child logger with its own label.
  return logger.child({ name });
}

export { getLogger };
export type { Logger };
