import type { FastifyInstance } from 'fastify';
import type { Hello } from '../contract/hello.ts';

/** The example route. Replace it with the project's own. */
export async function hello(app: FastifyInstance): Promise<void> {
  app.get('/hello', async (): Promise<Hello> => {
    const { name, commit, startedAt } = app.deployment;
    return { name, commit, startedAt: startedAt.toISOString() };
  });
}
