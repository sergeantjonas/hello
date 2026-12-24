// How a project's image is run: the limits, the rights and the health check.
// The page tests start the image with exactly these, so a project that does
// not fit them fails here and not on the server.

export const PORT = 3000;
export const MEMORY_MB = 256;

/** A new container has to turn healthy within this time. */
export const HEALTHY_WITHIN_SECONDS = 30;

// The image has no curl, and every project has Node. node:http and not fetch:
// it starts faster and takes half the memory, every five seconds.
const HEALTH_COMMAND = `node -e "require('node:http').get('http://127.0.0.1:${PORT}/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"`;

export function runArguments(options: { name: string; image: string; deployNumber: number }) {
  return [
    ...['--name', options.name],
    // A free port on this machine only, never on the network.
    ...['--publish', `127.0.0.1::${PORT}`],
    ...['--env', `DEPLOY_NUMBER=${options.deployNumber}`],
    // No swap on top of the memory, so a leak is killed and not slowed down.
    ...['--memory', `${MEMORY_MB}m`, '--memory-swap', `${MEMORY_MB}m`],
    ...['--cpus', '1'],
    ...['--pids-limit', '128'],
    ...['--cap-drop', 'ALL', '--security-opt', 'no-new-privileges'],
    ...['--log-opt', 'max-size=10m', '--log-opt', 'max-file=3'],
    ...['--health-cmd', HEALTH_COMMAND],
    ...['--health-interval', '5s', '--health-timeout', '3s', '--health-retries', '3'],
    // Asked every second while starting, so a good version is seen quickly.
    ...['--health-start-period', `${HEALTHY_WITHIN_SECONDS}s`, '--health-start-interval', '1s'],
    options.image,
  ];
}
