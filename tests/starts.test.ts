import { drizzle } from 'drizzle-orm/node-postgres';
import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startsSchema } from '../src/contract/starts.ts';
import { buildApp } from '../src/server/app.ts';
import { starts } from '../src/server/db/schema.ts';

// Every test file has a database of its own, with all migrations and no data.
const db = drizzle(process.env.DATABASE_URL ?? '');
let app: ReturnType<typeof buildApp>;
afterAll(() => db.$client.end());
beforeEach(() => db.delete(starts));
afterEach(async () => {
  vi.unstubAllEnvs();
  await app.close();
});

/** Starts the server with what the deployer tells it. */
async function startWith(env: Record<string, string>) {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  app = buildApp({ logger: false });
  await app.ready();
}

test('GET /api/starts answers with the newest start first', async () => {
  const earlier = { commit: 'a1', deployNumber: 6, startedAt: new Date('2026-01-01') };
  await db.insert(starts).values(earlier);

  await startWith({ DEPLOY_NUMBER: '7' });
  await vi.waitFor(async () => expect(await db.$count(starts)).toBe(2), 5_000);

  const response = await app.inject({ method: 'GET', url: '/api/starts' });
  expect(response.statusCode).toBe(200);
  const shown = startsSchema.parse(response.json()).starts;
  expect(shown.map(({ deployNumber }) => deployNumber)).toEqual([7, 6]);
});

test('a start is not noted on a laptop, nor in the check of a new version', async () => {
  await startWith({});
  await app.close();
  await startWith({ DEPLOY_NUMBER: '7', DEPLOY_CHECK: 'true' });
  await app.close();

  expect(await db.$count(starts)).toBe(0);
});

test('the site answers without its database', async () => {
  await startWith({ DEPLOY_NUMBER: '7', DATABASE_URL: 'postgres://app@127.0.0.1:1/app' });

  const response = await app.inject({ method: 'GET', url: '/api/hello' });

  expect(response.statusCode).toBe(200);
});
