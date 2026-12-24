import type { Project } from './project.ts';
import { CheckFailed, read } from './run.ts';

const REGISTRY = 'ghcr.io';
// The server is x86. An image for another chip would upload fine and then
// fail to start there.
const PLATFORM = 'linux/amd64';

/**
 * The name to upload the project's image under. Fails when the image is not fit
 * to be uploaded, and changes nothing.
 */
export function uploadName(project: Project): string {
  if (!/^[0-9a-f]{40}$/.test(project.commit)) {
    throw new CheckFailed(
      `the image would be tagged ${project.commit}, and only an image built from a commit as it is can be uploaded. Commit or undo the changes, and run \`pnpm verify\` again.`,
    );
  }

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
  return `${REGISTRY}/${owner.toLowerCase()}/${project.name}`;
}
