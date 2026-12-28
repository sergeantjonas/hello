# hello

The first project on the vyoh platform: one page, two API routes, a small
database, and the checks they have to pass. It is live at
[hello.vyoh.gg](https://hello.vyoh.gg). A new project starts out much the same,
from the template in `@vyoh/create`.

For own use, without support. It has no licence.

## Working on it

You need pnpm and Docker. pnpm fetches the right Node itself: the version is in
`package.json`, and the Node on your machine is not used or changed.

```sh
pnpm dev                # the page on http://localhost:5173, the API behind it
pnpm verify             # the checks a change has to pass
pnpm format             # fixes formatting and what the linter can fix
pnpm platform contract  # writes contract.json, after a change to a route that others use
pnpm db:generate        # writes a migration, after a change to a table
```

`pnpm dev` gives the server a free port, so two projects can run at once. The page
of the second one is then on the next port, which Vite prints.

`pnpm verify` stops at the first check that fails. A name runs one check alone,
such as `pnpm verify api`. The checks are:

1. `setup`: the project fits the installed version of `@vyoh/platform`, and its
   tests measure its look. When it does not fit, `pnpm platform update` writes what
   is missing.
2. `format`: formatting and lint
3. `types`: types
4. `contract`: `contract.json` fits the routes and breaks nothing for its users
5. `api`: API tests
6. `build`: build of the page and the image, with the page's size
7. `page`: page tests against that image, at phone size in WebKit and at desktop
   size in Chromium

The last one fetches both browsers the first time, about 170 MB.

In a project that uses the contract of another one, `copies` comes after
`contract`: the other project still does what the copy says. The README of
`@vyoh/platform` says how to take one over.

Between `contract` and `api` comes `migrations`: the migrations make the tables
that the code names, and the version from before can work after each of them.

## The database

It is Postgres, in Docker on this machine. `pnpm dev` starts it and runs the
migrations that wait. Its data stays until `pnpm platform database reset`. The
tests have databases of their own.

To change a table, change `src/server/db/schema.ts`, run `pnpm db:generate`, and
commit the folder that this writes. `pnpm dev` runs it the next time it starts.
While a migration runs on the server, the version from before still answers. So
removing, renaming or requiring a column takes two merges. The README of
`@vyoh/platform` says how, under "Migrations".

It has one table, `starts`, with a row for every start on the server. `hello` does
not need it. It is there so that every deploy of `hello` goes through the steps for
a database, and every night makes a backup of one.

## The pipeline

GitHub runs `pnpm verify` on every pull request. After a merge it runs it again
on `main`, uploads the tested image to `ghcr.io` under the hash of its commit,
and brings it live at `hello.vyoh.gg`. That last job only runs while the
repo has a variable `DEPLOYS` with the value `on`.

`main` only changes through a pull request whose `verify` is green. How a deploy
works is in the README of `@vyoh/platform`. Nothing else should write to the
branch `deploy`.

```sh
pnpm run deploy <commit>   # goes back to a commit, and holds the next merges
pnpm run deploy --release  # ends the hold with the newest commit of main
```

Going back holds the deploys, because the next merge would bring the fault back.
A merge during a hold still uploads its image, and its run then fails and says
how to release the hold.

## Where things are

| Path             | What                                                         |
| ---------------- | ------------------------------------------------------------ |
| `platform.jsonc` | name, address and audience of the project                    |
| `contract.json`  | what other projects may use, written by a command            |
| `src/contract/`  | the shape of what the API answers, shared by server and page |
| `src/server/`    | the API                                                      |
| `src/web/`       | the page, with its look in `look.css`                        |
| `docs/look.md`   | what the look is for                                         |
| `tests/`         | API tests (`*.test.ts`), page and image tests (`*.spec.ts`)  |
| `.github/`       | the pipeline, which only calls the commands above            |

The server is `@vyoh/server`: it answers `/health` with the commit and the
deploy number, and serves the built page. The checks, the image and the deploy
are `@vyoh/platform`. The button, and what else projects share of how they look, is
`@vyoh/ui`.
