// Uploads the image that `pnpm verify` built for the checked-out commit and
// prints its digest, which is what a deploy names. Signing in to the registry
// is done by whoever calls this.
//
//   pnpm run push

import { readProject } from './lib/project.ts';
import { CheckFailed, needDocker, read, run } from './lib/run.ts';
import { uploadName } from './lib/upload.ts';

try {
  push();
} catch (error) {
  if (!(error instanceof CheckFailed)) throw error;
  console.error(`✗ Push stopped: ${error.message}`);
  process.exit(1);
}

function push(): void {
  const project = readProject();
  needDocker();
  const name = uploadName(project);
  const tagged = `${name}:${project.commit}`;
  run('docker', ['tag', project.image, tagged]);
  run('docker', ['push', tagged]);

  const digests = read('docker', [
    'image',
    'inspect',
    '--format',
    '{{join .RepoDigests "\\n"}}',
    tagged,
  ]);
  const digest = digests?.split('\n').find((line) => line.startsWith(`${name}@sha256:`));
  if (digest === undefined) {
    throw new CheckFailed(`${tagged} was uploaded, but Docker does not report its digest.`);
  }
  console.log(`\nUploaded ${tagged}`);
  console.log(`Digest: ${digest}`);
}
