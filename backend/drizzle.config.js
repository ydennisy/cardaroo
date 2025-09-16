import { existsSync } from 'node:fs';
import Module from 'node:module';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'drizzle-kit';

const resolverPatchedFlag = Symbol.for('gcards.drizzle.ts-module-resolution');

// drizzle-kit executes the schema under CJS and only resolves .js specifiers
// our schema imports like '../../domain/commerce.js' (ESM requirement) but the
// code lives as TypeScript, so the CLI throws "Cannot find module ...commerce.js"
if (!globalThis[resolverPatchedFlag]) {
  const buildPatchedResolver = (resolveFn) => {
    const patched = function (request, parent, isMain, options) {
      try {
        return resolveFn.call(this, request, parent, isMain, options);
      } catch (error) {
        if (
          error?.code === 'MODULE_NOT_FOUND' &&
          typeof request === 'string' &&
          request.endsWith('.js') &&
          parent?.filename
        ) {
          const parentDir = dirname(parent.filename);
          const candidateTsPath = resolve(parentDir, request).replace(
            /\.js$/,
            '.ts'
          );

          if (existsSync(candidateTsPath)) {
            // redirect requests to the actual TypeScript source so imports still match
            // this keeps drizzle-kit happy without changing the runtime import paths
            return resolveFn.call(
              this,
              candidateTsPath,
              parent,
              isMain,
              options
            );
          }
        }

        throw error;
      }
    };

    Object.defineProperty(patched, resolverPatchedFlag, { value: true });
    return patched;
  };

  let activeResolver = buildPatchedResolver(Module._resolveFilename);

  Object.defineProperty(Module, '_resolveFilename', {
    configurable: true,
    enumerable: false,
    get() {
      return activeResolver;
    },
    set(nextResolver) {
      activeResolver = buildPatchedResolver(nextResolver);
    },
  });

  globalThis[resolverPatchedFlag] = true;
}

const databaseUrl = process.env.DATABASE_URL;
const databaseToken =
  process.env.DATABASE_TOKEN ?? process.env.DATABASE_AUTH_TOKEN ?? undefined;

const usesTurso =
  typeof databaseUrl === 'string' && databaseUrl.startsWith('libsql://');

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required for drizzle-kit configuration');
}

if (usesTurso && !databaseToken) {
  throw new Error(
    'DATABASE_TOKEN or DATABASE_AUTH_TOKEN is required when DATABASE_URL uses libsql://'
  );
}

const dbCredentials = usesTurso
  ? { url: databaseUrl, authToken: databaseToken }
  : { url: databaseUrl };

export default defineConfig({
  out: './drizzle',
  schema: './src/external/database/schema.ts',
  dialect: usesTurso ? 'turso' : 'sqlite',
  dbCredentials,
});
