import { readFileSync } from 'node:fs';
import { type ParseError, parse } from 'jsonc-parser';
import { CheckFailed, read } from './run.ts';

export type Project = {
  name: string;
  /** Where it is online, such as `hello.vyoh.gg`. */
  address: string;
  nodeVersion: string;
  /** The checked-out commit, with `-dirty` when files differ from it. */
  commit: string;
  /** The GitHub address of the repo, or empty when it has none yet. */
  repo: string;
  /** The local image for this commit. */
  image: string;
};

/** The images built by this run, so a later check knows its image is fresh. */
export const builtNow = new Set<string>();

export function readProject(): Project {
  const mistakes: ParseError[] = [];
  const file = parse(readFileSync('platform.jsonc', 'utf8'), mistakes) as
    | { name?: unknown; address?: unknown }
    | undefined;
  if (mistakes.length > 0) {
    throw new CheckFailed('platform.jsonc cannot be read: it is not valid JSON with comments.');
  }
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  const name = file?.name;
  if (typeof name !== 'string' || name === '') {
    throw new CheckFailed('platform.jsonc has no "name". Add one, such as "name": "hello".');
  }
  const address = file?.address;
  if (typeof address !== 'string' || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(address)) {
    throw new CheckFailed(
      'platform.jsonc needs an "address" without https:// or a path, such as "hello.vyoh.gg".',
    );
  }
  // The server reports the name from package.json, the image takes it from here.
  if (manifest.name !== name) {
    throw new CheckFailed(
      `platform.jsonc says the project is "${name}", package.json says "${manifest.name}". Make "name" the same in both.`,
    );
  }
  const nodeVersion = manifest.devEngines?.runtime?.version;
  if (typeof nodeVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(nodeVersion)) {
    throw new CheckFailed(
      'package.json needs an exact Node version in devEngines.runtime.version, such as "26.15.1".',
    );
  }
  const commit = readCommit();
  return { name, address, nodeVersion, commit, repo: readRepo(), image: `${name}:${commit}` };
}

function readCommit(): string {
  const head = read('git', ['rev-parse', 'HEAD']);
  if (head === undefined) return 'uncommitted';
  return read('git', ['status', '--porcelain']) === '' ? head : `${head}-dirty`;
}

function readRepo(): string {
  const origin = read('git', ['remote', 'get-url', 'origin']) ?? '';
  const match = /github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(origin);
  return match ? `https://github.com/${match[1]}/${match[2]}` : '';
}
