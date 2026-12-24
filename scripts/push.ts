// Uploads the image that `pnpm verify` built for the checked-out commit and
// prints its digest, which is what a deploy names. Signing in to the registry
// is done by whoever calls this.
//
//   pnpm run push

import { readProject } from './lib/project.ts';
import { CheckFailed, needDocker, read, run } from './lib/run.ts';

const REGISTRY = 'ghcr.io';
// The server is x86. An image for another chip would upload fine and then
// fail to start there.
const PLATFORM = 'linux/amd64';

try {
  push();
} catch (error) {
  if (!(error instanceof CheckFailed)) throw error;
  console.error(`✗ Push stopped: ${error.message}`);
  process.exit(1);
}

function push(): void {
  const project = readProject();
  if (!/^[0-9a-f]{40}$/.test(project.commit)) {
    throw new CheckFailed(
      `the image would be tagged ${project.commit}, and only an image built from a commit as it is can be uploaded. Commit or undo the changes, and run \`pnpm verify\` again.`,
    );
  }
  needDocker();

  const inspected = read('docker', [
    'image',
    'inspect',
    '--format',
    '{{.Os}}/{{.Architecture}} {{index .Config.Labels "org.opencontainers.image.revision"}} {{index .Config.Labels "org.opencontainers.image.source"}}',
    project.image,
  ]);
  if (inspected === undefined) {
    throw new CheckFailed(`there is no image ${project.image}. Run \`pnpm verify\` first.`);
  }
  const [platform, revision, source = ''] = inspected.split(' ');
  if (revision !== project.commit) {
    throw new CheckFailed(
      `image ${project.image} says it was built from ${revision || 'no commit'}. Run \`pnpm verify\` again.`,
    );
  }
  // GitHub links an image to the repo its label names at the first upload.
  // Without that link the pipeline of the repo may not upload the next one.
  const owner = /^https:\/\/github\.com\/([^/]+)\/[^/]+$/.exec(source)?.[1];
  if (owner === undefined) {
    throw new CheckFailed(
      `image ${project.image} names no repo. Give this clone a GitHub remote called origin, and run \`pnpm verify\` again.`,
    );
  }
  if (platform !== PLATFORM) {
    throw new CheckFailed(
      `image ${project.image} is for ${platform}, and the server needs ${PLATFORM}. Build it on an x86 machine, such as GitHub's.`,
    );
  }

  // The registry accepts lowercase names only, and an owner may have capitals.
  const name = `${REGISTRY}/${owner.toLowerCase()}/${project.name}`;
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
  console.log(`\nUploaded ${tagged} for ${platform}`);
  console.log(`Digest: ${digest}`);
}
