// Runs the checks a change has to pass, in order, and stops at the first that
// fails. The same command runs on a laptop and in the pipeline.
//
//   pnpm verify              all five
//   pnpm verify build page   only these, still in order

import { api } from './checks/api.ts';
import { build } from './checks/build.ts';
import { format } from './checks/format.ts';
import { page } from './checks/page.ts';
import { types } from './checks/types.ts';
import { CheckFailed } from './lib/run.ts';

const checks = [
  { name: 'format', title: 'Formatting and lint', run: format },
  { name: 'types', title: 'Types', run: types },
  { name: 'api', title: 'API tests', run: api },
  { name: 'build', title: 'Build of the page and the image', run: build },
  { name: 'page', title: 'Page tests against the image', run: page },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !checks.some((check) => check.name === name));
if (unknown.length > 0) {
  console.error(
    `No check is called ${unknown.join(' or ')}. There are: ${checks.map((check) => check.name).join(', ')}.`,
  );
  process.exit(2);
}

const started = Date.now();
for (const [index, check] of checks.entries()) {
  if (wanted.length > 0 && !wanted.includes(check.name)) continue;
  console.log(`\n── ${index + 1}/${checks.length} ${check.title} ──\n`);
  const checkStarted = Date.now();
  try {
    await check.run();
  } catch (error) {
    if (!(error instanceof CheckFailed)) throw error;
    console.error(`\n✗ ${check.title} failed: ${error.message}`);
    process.exit(1);
  }
  console.log(`\n✓ ${check.title}, ${seconds(checkStarted)}`);
}
console.log(`\nAll checks passed in ${seconds(started)}.`);

function seconds(since: number): string {
  return `${((Date.now() - since) / 1000).toFixed(1)} s`;
}
