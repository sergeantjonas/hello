import { queryOptions, useQuery } from '@tanstack/react-query';
import { ask } from '@vyoh/server/page';
import { startsSchema } from '../contract/starts.ts';
import { dateTime, shortCommit } from './format.ts';

export const startsQuery = queryOptions({
  queryKey: ['starts'],
  queryFn: ({ signal }) => ask('/api/starts', startsSchema, { signal }),
});

/** The last starts, from the database. */
export function LastStarts() {
  const { data, isError } = useQuery(startsQuery);

  return (
    <section
      aria-labelledby="starts"
      className="rounded-lg border border-border bg-card p-5 sm:p-6"
    >
      <h2 id="starts" className="text-sm font-medium text-muted-foreground">
        Last starts on the server
      </h2>
      {data && data.starts.length > 0 ? (
        <ol className="mt-4 flex min-h-42 flex-col gap-3">
          {data.starts.map((start) => (
            <li key={start.startedAt} className="flex flex-wrap justify-between gap-x-6 gap-y-1">
              <time dateTime={start.startedAt}>{dateTime.format(new Date(start.startedAt))}</time>
              <span className="text-muted-foreground">
                deploy {start.deployNumber},{' '}
                <span className="font-mono text-[0.9375rem]" title={start.commit}>
                  {shortCommit(start.commit)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        // As high as five starts, so the page does not jump when they come.
        <p
          key={isError ? 'error' : 'text'}
          role={isError && !data ? 'alert' : undefined}
          className="mt-4 min-h-42 text-muted-foreground"
        >
          {data ? 'None yet.' : isError ? 'They cannot be shown now.' : 'Asking the server…'}
        </p>
      )}
    </section>
  );
}
