import { useQuery } from '@tanstack/react-query';
import { from } from '@vyoh/server/query';
import { Button } from '@vyoh/ui/button';
import { NoAnswer } from '@vyoh/ui/no-answer';
import { useRef } from 'react';
import { helloSchema } from '../contract/hello.ts';
import { moment, shortCommit } from './format.ts';
import { LastStarts } from './starts.tsx';

// Checks the answer against the contract, so one of another shape fails here and not
// somewhere in the middle of a render.
export const helloQuery = from('/api/hello', helloSchema);

const ANSWER_TEXTS = {
  loading: 'Asking the server…',
  again: 'Try again',
  failed: () => (
    <>
      <span className="font-medium text-destructive">The server did not answer.</span> It may be
      restarting. Trying again usually helps.
    </>
  ),
};

export function HelloPage() {
  const hello = useQuery(helloQuery);
  const { data, isError, isFetching, refetch } = hello;
  const heading = useRef<HTMLHeadingElement>(null);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-8 px-5 py-12 sm:px-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">hello</h1>
        <p className="text-lg text-pretty text-muted-foreground">
          An empty project, ready to become something.
        </p>
      </header>

      <section
        aria-labelledby="running"
        className="rounded-lg border border-border bg-card p-5 sm:p-6"
      >
        <h2
          id="running"
          ref={heading}
          tabIndex={-1}
          className="text-sm font-medium text-muted-foreground outline-none"
        >
          What is running
        </h2>

        {data ? (
          <>
            <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3">
              <dt className="text-muted-foreground">Project</dt>
              <dd className="font-medium break-words">{data.name}</dd>
              <dt className="text-muted-foreground">Commit</dt>
              <dd className="font-mono text-[0.9375rem] break-all" title={data.commit}>
                {shortCommit(data.commit)}
              </dd>
              <dt className="text-muted-foreground">Started</dt>
              <dd>
                <time dateTime={data.startedAt}>{moment(data.startedAt)}</time>
              </dd>
            </dl>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Button variant="outline" busy={isFetching} onClick={() => refetch()}>
                {isFetching ? 'Checking…' : 'Check again'}
              </Button>
              {/* Hidden and not removed while a check runs, so the card keeps its size. */}
              {isError ? (
                // What is shown stays: it was true a moment ago.
                <p
                  role="alert"
                  className={`text-sm font-medium text-destructive ${isFetching ? 'invisible' : ''}`}
                >
                  The server did not answer this time.
                </p>
              ) : (
                <p
                  className={`flex items-center gap-2 text-sm text-muted-foreground ${isFetching ? 'invisible' : ''}`}
                >
                  <span aria-hidden="true" className="size-2 rounded-full bg-success" />
                  Answering
                </p>
              )}
            </div>
          </>
        ) : (
          <NoAnswer className="mt-4" query={hello} focus={heading} texts={ANSWER_TEXTS} />
        )}
      </section>

      <LastStarts />
    </main>
  );
}
