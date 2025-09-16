import { existsSync } from 'node:fs';
import Module from 'node:module';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'drizzle-kit';

const resolverPatchedFlag = Symbol.for('gcards.drizzle.ts-module-resolution');

// drizzle-kit executes the schema under CJS and only resolves .js specifiers
// our schema imports like '../../domain/commerce.js' (ESM requirement) but the
// code lives as TypeScript, so the CLI throws "Cannot find module ...commerce.js"
if (!globalThis[resolverPatchedFlag]) {
  const originalResolveFilename = Module._resolveFilename;

  Module._resolveFilename = function (request, parent, isMain, options) {
    if (
      typeof request === 'string' &&
      request.endsWith('.js') &&
      request.startsWith('.') &&
      parent?.filename
    ) {
      const parentDir = dirname(parent.filename);
      const candidateTsPath = resolve(parentDir, request).replace(/\.js$/, '.ts');

      if (existsSync(candidateTsPath)) {
        // redirect requests to the actual TypeScript source so imports still match
        // this keeps drizzle-kit happy without changing the runtime import paths
        return originalResolveFilename.call(
          this,
          candidateTsPath,
          parent,
          isMain,
          options
        );
      }
    }

    return originalResolveFilename.call(this, request, parent, isMain, options);
  };

  globalThis[resolverPatchedFlag] = true;
}

export default defineConfig({
  out: './drizzle',
  schema: './src/external/database/schema.ts',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
