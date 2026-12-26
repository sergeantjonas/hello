import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// Every table has to be exported from this file: `pnpm verify` reads them here.

/** Every time that this project started on the server. */
export const starts = pgTable('starts', {
  id: uuid().primaryKey().defaultRandom(),
  commit: text().notNull(),
  deployNumber: integer('deploy_number').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
});
