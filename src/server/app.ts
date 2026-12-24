import type { FastifyInstance } from 'fastify';
import pkg from '../../package.json' with { type: 'json' };
import { hello } from './hello.ts';
import { createServer, type ServerOptions } from './platform/index.ts';

export function buildApp(options: Omit<ServerOptions, 'name'> = {}): FastifyInstance {
  const app = createServer({ name: pkg.name, ...options });
  app.register(hello, { prefix: '/api' });
  return app;
}
