import * as z from 'zod/mini';

/** What `GET /api/starts` answers. */
export const startsSchema = z.object({
  starts: z.array(
    z.object({ commit: z.string(), deployNumber: z.int(), startedAt: z.iso.datetime() }),
  ),
});

export type Starts = z.infer<typeof startsSchema>;
