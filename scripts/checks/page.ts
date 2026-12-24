import { setTimeout as sleep } from 'node:timers/promises';
import { HEALTHY_WITHIN_SECONDS, MEMORY_MB, PORT, runArguments } from '../lib/container.ts';
import { builtNow, readProject } from '../lib/project.ts';
import { CheckFailed, MB, needDocker, read, run } from '../lib/run.ts';

const CGROUP = '/sys/fs/cgroup';
const DEPLOY_NUMBER = 1;

export async function page(): Promise<void> {
  needDocker();
  const project = readProject();
  if (read('docker', ['image', 'inspect', '--format', '{{.Id}}', project.image]) === undefined) {
    throw new CheckFailed(`There is no image ${project.image}. Run \`pnpm verify build\` first.`);
  }
  if (!builtNow.has(project.image) && !/^[0-9a-f]{40}$/.test(project.commit)) {
    console.log('Files differ from the last commit. This tests the image as it was last built.\n');
  }

  // Quick when the browsers are there. On a build machine it also installs the
  // system libraries they need, which takes root rights.
  const withLibraries = process.env.CI ? ['--with-deps'] : [];
  run('playwright', ['install', ...withLibraries, '--only-shell', 'webkit', 'chromium']);

  const name = `${project.name}-verify-${process.pid}`;
  const remove = () => read('docker', ['rm', '--force', name]);
  // Ctrl-C would otherwise end this script and leave the container running.
  const interrupted = () => {
    remove();
    process.exit(130);
  };
  process.once('SIGINT', interrupted);
  process.once('SIGTERM', interrupted);
  try {
    const settings = runArguments({ name, image: project.image, deployNumber: DEPLOY_NUMBER });
    if (read('docker', ['run', '--detach', ...settings], 'show') === undefined) {
      throw new CheckFailed(`Could not start a container from ${project.image}.`);
    }
    await waitUntilHealthy(name);
    const address = read('docker', ['port', name, String(PORT)])?.split('\n')[0];
    if (!address) throw new CheckFailed(`Container ${name} published no port.`);

    try {
      run('playwright', ['test'], {
        BASE_URL: `http://${address}`,
        EXPECTED_COMMIT: project.commit,
        EXPECTED_DEPLOY_NUMBER: String(DEPLOY_NUMBER),
      });
    } catch (error) {
      console.log('\nThe last lines the server logged:\n');
      run('docker', ['logs', '--tail', '40', name]);
      throw error;
    }

    printMemory(name);
    stopCleanly(name);
  } finally {
    remove();
    // A signal that arrived while a command ran is delivered only now.
    await sleep(10);
    process.off('SIGINT', interrupted);
    process.off('SIGTERM', interrupted);
  }
}

async function waitUntilHealthy(name: string): Promise<void> {
  const deadline = Date.now() + HEALTHY_WITHIN_SECONDS * 1000;
  while (Date.now() < deadline) {
    const state = read('docker', [
      'inspect',
      '--format',
      '{{.State.Running}} {{.State.ExitCode}} {{.State.Health.Status}}',
      name,
    ]);
    const [running, exitCode, health] = (state ?? '').split(' ');
    if (health === 'healthy') return;
    if (running === 'false') {
      run('docker', ['logs', '--tail', '40', name]);
      throw new CheckFailed(
        `The server stopped while starting, with exit code ${exitCode}. Its last log lines are above.`,
      );
    }
    await sleep(250);
  }
  run('docker', ['logs', '--tail', '40', name]);
  throw new CheckFailed(
    `The image did not turn healthy within ${HEALTHY_WITHIN_SECONDS} seconds. Its last log lines are above.`,
  );
}

/**
 * Says how close the project came to its memory limit. Files the kernel keeps
 * in memory are left out: it drops those when the room is needed.
 */
function printMemory(name: string): void {
  const stat = read('docker', ['exec', name, 'cat', `${CGROUP}/memory.stat`]) ?? '';
  const events = read('docker', ['exec', name, 'cat', `${CGROUP}/memory.events`]) ?? '';
  const used = Number(/^anon (\d+)$/m.exec(stat)?.[1]);
  const timesAtLimit = Number(/^max (\d+)$/m.exec(events)?.[1]);
  if (Number.isNaN(used)) return;
  console.log(`\nMemory in use after the tests: ${MB(used)} of ${MEMORY_MB} MB`);
  if (timesAtLimit > 0) console.log(`It reached the limit ${timesAtLimit} times.`);
}

/** Stopping is part of the check: a deploy stops the old version every time. */
function stopCleanly(name: string): void {
  if (read('docker', ['stop', name], 'show') === undefined) {
    throw new CheckFailed(`Docker could not stop container ${name}.`);
  }
  const [exitCode, outOfMemory] = (
    read('docker', ['inspect', '--format', '{{.State.ExitCode}} {{.State.OOMKilled}}', name]) ?? ''
  ).split(' ');
  if (outOfMemory === 'true') {
    throw new CheckFailed(`The container ran out of its ${MEMORY_MB} MB of memory.`);
  }
  if (exitCode !== '0') {
    run('docker', ['logs', '--tail', '40', name]);
    throw new CheckFailed(`The container did not stop cleanly: it exited with code ${exitCode}.`);
  }
}
