# hello

What is unusual here. The README has the commands and the layout.

- **Node comes from pnpm.** `package.json` pins it and pnpm downloads it. Run
  everything through `pnpm`: a bare `node` is the machine's own, which may be
  older.
- **The server's TypeScript is not built.** Node runs `src/server` and
  `src/contract` as they are. So imports name the file with its `.ts`, type
  imports say `import type`, and enums and parameter properties do not work.
- **`src/server/platform/` and `scripts/` are not this project's.** They are
  the same in every project and will move into the packages `@vyoh/server` and
  `@vyoh/platform`. A change there is a change for all projects: keep project
  code out, and say so when one is needed.
- **Only `dependencies` reach the image.** What the server imports goes there.
  What the page imports goes in `devDependencies`, because Vite bundles it.
- **`src/contract` uses `zod/mini`,** because the page loads it too.
- **Install scripts of dependencies do not run,** and a version must be a day
  old before pnpm installs it. Both are settings in `pnpm-workspace.yaml`. A new
  dependency that needs its script stops the install until it is listed there.
- **Run `pnpm verify` before a commit.** Its last two checks need Docker.
