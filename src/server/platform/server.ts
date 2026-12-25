import Fastify, { type FastifyInstance } from 'fastify';
import { hideServerErrors } from './errors.ts';
import platform, { type PlatformOptions } from './plugin.ts';

export type ServerOptions = PlatformOptions & {
  /** `false` keeps tests quiet. */
  logger?: boolean;
};

// Docker kills a container ten seconds after asking it to stop. Giving up just
// before that leaves a log line instead of a silent kill.
const SHUTDOWN_TIMEOUT_MS = 8_000;

export function createServer(options: ServerOptions): FastifyInstance {
  const { logger = true, ...platformOptions } = options;
  const app = Fastify({
    logger: logger && { level: process.env.LOG_LEVEL || 'info', name: options.name },
  });
  // Here and not in the plugin below, because a route keeps the error handler
  // that was set when its own plugin loaded.
  hideServerErrors(app);
  app.register(platform, platformOptions);
  return app;
}

/** Listens on `HOST` and `PORT`, and closes cleanly on SIGTERM or SIGINT. */
export async function start(app: FastifyInstance): Promise<void> {
  let stopping = false;
  const stop = (signal: NodeJS.Signals): void => {
    if (stopping) return;
    stopping = true;
    app.log.info({ signal }, 'shutting down');
    setTimeout(() => {
      app.log.error('shutdown took too long, exiting');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();
    // Stops taking connections and waits for the requests still being answered.
    app.close().then(
      () => process.exit(0),
      (error: unknown) => {
        app.log.error(error, 'shutdown failed');
        process.exit(1);
      },
    );
  };
  // A connection that is kept open would get its next request after the
  // server stopped listening, so every answer from now on closes it. Without
  // this, a request in flight at the signal held the shutdown until the timeout.
  app.addHook('onSend', async (_request, reply) => {
    if (stopping) reply.header('connection', 'close');
  });
  // An answer whose headers had left before the signal still promised to keep
  // the connection. This closes it once that answer has been written out.
  app.addHook('onResponse', async (request) => {
    if (stopping) request.raw.socket.destroySoon();
  });
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);

  await app.listen({
    host: process.env.HOST || '127.0.0.1',
    port: Number(process.env.PORT || 3000),
  });
  const { commit, deployNumber } = app.deployment;
  app.log.info({ commit, deployNumber }, 'started');
}
