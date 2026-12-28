import { dates, en, zoneOfVisitor } from '@vyoh/server/dates';

/** In the zone of the visitor. */
export const { moment } = dates(zoneOfVisitor(), en);

/** Twelve characters of the hash, and whatever follows it, such as `-dirty`. */
export function shortCommit(commit: string): string {
  return commit.replace(/^([0-9a-f]{12})[0-9a-f]*/, '$1');
}
