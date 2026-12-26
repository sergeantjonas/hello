import { setTimeout as sleep } from 'node:timers/promises';
import type { Server } from '@vyoh/server';
import type { Database } from '@vyoh/server/database';
import { startsSchema } from '../contract/starts.ts';
import * as schema from './db/schema.ts';

// After a reboot the database can take longer to start than this server.
const TRIES = 6;
const PAUSE_MS = 5_000;

/** Notes every start on the server, and shows the last ones, the newest first. */
export const starts = (db: Database<typeof schema>) => async (app: Server) => {
  const { commit, deployNumber, startedAt, isCheck } = app.deployment;
  const closing = new AbortController();
  let noted: Promise<void> | undefined;

  async function note(deployNumber: number): Promise<void> {
    for (let left = TRIES - 1; ; left -= 1) {
      try {
        await db.insert(schema.starts).values({ commit, deployNumber, startedAt });
        return;
      } catch (error) {
        if (closing.signal.aborted) return;
        if (left === 0) return app.log.error(error, 'could not note this start');
      }
      await sleep(PAUSE_MS, undefined, { signal: closing.signal }).catch(() => {});
      if (closing.signal.aborted) return;
    }
  }

  app.addHook('onReady', async () => {
    // Only a version that visitors use: not its check, and nothing on a laptop.
    if (deployNumber === null || isCheck) return;
    // Not waited for: the site has to answer, also when its database does not.
    noted = note(deployNumber);
  });
  app.addHook('onClose', async () => {
    closing.abort();
    await noted;
  });

  app.get('/starts', { schema: { response: { 200: startsSchema } } }, async () => {
    const rows = await db.query.starts.findMany({ orderBy: { startedAt: 'desc' }, limit: 5 });
    return { starts: rows.map((row) => ({ ...row, startedAt: row.startedAt.toISOString() })) };
  });
};
