# hello

What is unusual here. The README has the commands and the layout.

- **Node comes from pnpm.** `package.json` pins it and pnpm downloads it. Run
  everything through `pnpm`: a bare `node` is the machine's own, which may be
  older.
- **The server's TypeScript is not built.** Node runs `src/server` and
  `src/contract` as they are. So imports name the file with its `.ts`, type
  imports say `import type`, and enums and parameter properties do not work.
- **Some of this is not this project's:** `src/server/platform/`,
  `src/web/platform/`, `scripts/`, `Dockerfile`, `.dockerignore` and `.github/`.
  They are the same in every project and will move into the packages
  `@vyoh/server` and `@vyoh/platform` or be written by the starter. A change
  there is a change for all projects: keep project code out, and say so when one
  is needed.
- **The server's code is `src/server` and `src/contract`.** Only these two reach
  the image. Code elsewhere works on a laptop, and a route that loads it with
  `import()` fails only when it is live.
- **The API lives under `/api`,** in every project. What is missing there gets a
  404 as JSON. Any other address gets the page, unless it looks like a file.
- **Only `dependencies` reach the image.** What the server imports goes there.
  What the page imports goes in `devDependencies`, because Vite bundles it.
- **`src/contract` uses `zod/mini`,** because the page loads it too.
- **Install scripts of dependencies do not run,** and a version must be a day
  old before pnpm installs it. Both are settings in `pnpm-workspace.yaml`. A new
  dependency that needs its script stops the install until it is listed there.
- **A new pnpm version changes two things** in `packageManager`: the number and
  the hash behind it.
- **Run `pnpm verify` before a commit.** Its last two checks need Docker.
