/** What this process is a running copy of. */
export type Deployment = {
  name: string;
  /** The commit the image was built from; `unknown` outside an image. */
  commit: string;
  /** Rises with every deploy; `null` when nothing deployed this process. */
  deployNumber: number | null;
  startedAt: Date;
};

export function readDeployment(name: string, env: NodeJS.ProcessEnv = process.env): Deployment {
  return {
    name,
    commit: env.COMMIT || 'unknown',
    deployNumber: readDeployNumber(env.DEPLOY_NUMBER),
    startedAt: new Date(),
  };
}

// A value that is set but unreadable stops the start. Reporting `null` instead
// would let a deploy wait ten minutes for a number that can never appear.
function readDeployNumber(raw: string | undefined): number | null {
  if (raw === undefined || raw === '') return null;
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new Error(`DEPLOY_NUMBER must be a whole number above zero, but it is "${raw}".`);
  }
  return Number(raw);
}
