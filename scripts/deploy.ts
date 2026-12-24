// Brings a commit live. It writes the commit and its image to the `deploy`
// branch, which the server follows, and waits until the site runs it.
//
//   pnpm run deploy            the checked-out commit; the pipeline does this
//   pnpm run deploy <commit>   goes back to a commit, and holds the next merges
//   pnpm run deploy --release  ends the hold with the newest commit of main

import { appendFileSync } from 'node:fs';
import { short, type Wanted, writeDeploy } from './lib/deploy-branch.ts';
import { readProject } from './lib/project.ts';
import { findDigest, imageName } from './lib/registry.ts';
import { CheckFailed } from './lib/run.ts';
import { waitUntilLive } from './lib/wait.ts';

const args = process.argv.slice(2);
if (args.length > 1 || (args[0] && !/^(--release|[0-9a-f]{7,40})$/.test(args[0]))) {
  console.error('Give nothing, the hash of a commit, or --release.');
  process.exit(2);
}

let title = 'Deploy stopped';
try {
  report(`✓ ${await deploy(args[0])}`);
} catch (error) {
  if (!(error instanceof CheckFailed)) throw error;
  report(`✗ ${title}: ${error.message}`);
  process.exit(1);
}

async function deploy(given: string | undefined): Promise<string> {
  const project = readProject();
  const image = imageName(project.repo, project.name);
  if (image === undefined) {
    throw new CheckFailed('this clone has no GitHub remote called origin.');
  }

  const written = await writeDeploy(wantedBy(given, project.commit), {
    directory: '.',
    findDigest: (commit) => findDigest(image, commit),
    token: process.env.DEPLOY_TOKEN,
  });
  const { deployNumber, commit, hold } = written;
  title = `Deploy ${deployNumber} failed`;
  console.log(`Deploy ${deployNumber} is written: commit ${short(commit)}, ${written.digest}.`);
  if (hold) console.log('Merges are on hold from now on, until `pnpm run deploy --release`.');

  const url = `https://${project.address}`;
  console.log(`Waiting for ${url}. The server looks for a new deploy every minute.`);
  console.log('Stopping this command does not stop the deploy.');
  const live = await waitUntilLive({ name: project.name, url }, written);
  return live === deployNumber
    ? `Deploy ${deployNumber} is live at ${url}, with commit ${short(commit)}.`
    : `Deploy ${deployNumber} was live at ${url}, and deploy ${live} has already followed it.`;
}

function wantedBy(given: string | undefined, checkedOut: string): Wanted {
  if (given === '--release') return { form: 'release' };
  if (given !== undefined) return { form: 'go back', commit: given };
  if (!/^[0-9a-f]{40}$/.test(checkedOut)) {
    throw new CheckFailed(
      'files differ from the last commit, and only a merged commit can be deployed. Commit or undo the changes.',
    );
  }
  return { form: 'checked out', commit: checkedOut };
}

/** Says how it ended, and on GitHub also on the page of the run. */
function report(message: string): void {
  console.log(`\n${message}`);
  const page = process.env.GITHUB_STEP_SUMMARY;
  if (page) appendFileSync(page, `\`\`\`text\n${message}\n\`\`\`\n`);
}
