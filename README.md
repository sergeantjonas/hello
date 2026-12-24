# hello

An empty project on the vyoh platform: one page, one API route and the checks
they have to pass. It is meant for `hello.vyoh.gg` and is not online yet. New
projects will start as a copy of it.

For own use, without support. It has no licence.

## Working on it

You need pnpm and Docker. pnpm fetches the right Node itself: the version is in
`package.json`, and the Node on your machine is not used or changed.

```sh
pnpm dev       # the page on http://localhost:5173, the API behind it
pnpm verify    # the five checks a change has to pass
pnpm format    # fixes formatting and what the linter can fix
pnpm run push  # uploads the image of this commit; for the pipeline
```

`pnpm verify` stops at the first check that fails. A name runs one check alone,
such as `pnpm verify api`. The checks are:

1. `format`: formatting and lint
2. `types`: types
3. `api`: API tests
4. `build`: build of the page and the image, with the page's size
5. `page`: page tests against that image, at phone size in WebKit and at desktop
   size in Chromium

The last one fetches both browsers the first time, about 170 MB.

## The pipeline

`main` only changes through a pull request whose `verify` is green. GitHub runs
`pnpm verify` on every pull request. After a merge it runs it again on `main`
and then `pnpm run push`, which uploads the tested image as
`ghcr.io/sergeantjonas/hello:<commit>` and prints its digest.

`push` refuses an image with uncommitted changes, one built in a clone without
a GitHub remote, and one that is not for x86. So it stops on a Mac with an
Apple chip.

## Where things are

| Path             | What                                                                       |
| ---------------- | -------------------------------------------------------------------------- |
| `platform.jsonc` | name, address and audience of the project                                  |
| `src/contract/`  | the shape of what the API answers, shared by server and page               |
| `src/server/`    | the API. `platform/` is shared by all projects, the rest is this project's |
| `src/web/`       | the page. `platform/` is shared by all projects                            |
| `tests/`         | API tests (`*.test.ts`) and page tests (`*.spec.ts`)                       |
| `scripts/`       | the checks and the upload                                                  |
| `.github/`       | the pipeline, which only calls the scripts                                 |

The server answers `/health` with its commit and deploy number, serves the built
page, and keeps everything under `/api` for the project's own routes.
