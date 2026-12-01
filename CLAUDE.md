# Agent guide

`AGENTS.md` is a symlink to this file.

## What this repository is

Starter templates for Crowdin apps, consumed by `crowdin-serverless-apps create --template <name>` from [`@crowdin/serverless-apps-cli`](https://github.com/crowdin/serverless-apps). There is no root `package.json`: each directory under `templates/` is an independent pnpm project. Lockfiles are deliberately left out of git, so a template pins no dependency tree.

Each template has its own `README.md` and `CLAUDE.md`. Both are copied into every app made from the template, so each stands alone and is written for the developer of that app. How a template's app works (commands, entry points, SDK surface, toolchain) is in that template's `CLAUDE.md`: read it before changing the template, and keep it true in the same change.

There are no tests. Check a change with the template's own scripts, in its folder.

## Client-side template

`templates/client-side-base` is a client-side app: it runs in an iframe inside Crowdin and Crowdin Enterprise. Its sample is a projects dashboard. The template contains app code only. The `crowdin-serverless-apps` CLI owns Vite, Lingui, Biome and the base tsconfig (`extends: @crowdin/serverless-apps-cli/tsconfig.base.json`). This template stays free of toolchain config files (`vite.config`, `lingui.config`, `biome.json`): their absence is the point.

Its manifest keeps the `bundle` field for older versions of the CLI. Newer versions and Crowdin ignore it.

`templates/projects-dashboard-cli` and `templates/projects-dashboard-standalone` are the templates of earlier CLI versions, which download them by these paths. They stay as they are until those versions are out of use: change `client-side-base`, not them.

## Server-side template

`templates/server-side-base` is a server-side Crowdin app: a Cloudflare Worker built with `createCloudflareWorker` from `@crowdin/app-project-module/cloudflare`, which Crowdin hosts. It is a sample machine translation engine: a `customMT` module that returns every string with the target language in front, and one settings form in `profileResourcesMenu` and `organizationMenu`, so the app works in Crowdin and Crowdin Enterprise from the start. The developer makes it theirs or replaces the modules in `src/index.ts`. It shares nothing with the client-side template.

The CLI creates, builds and publishes the apps made from this template, and relies on its shape. Keep these parts as they are, or change them together with the CLI:

- no `manifest.json`, and `@crowdin/app-project-module` in `dependencies`;
- the placeholders `__APP_NAME__` and `__APP_IDENTIFIER__`, and the files they are in;
- `identifier: env.APP_IDENTIFIER` in `src/index.ts`;
- `scopes` in `src/index.ts` as a plain list written in place;
- `public` as the assets folder;
- `wrangler` as a dev dependency pinned to an exact version.

In the template folder only `pnpm typecheck` runs, once the dependencies are installed: Wrangler refuses the placeholder name in `wrangler.jsonc`, so `dev` and the build need an app that `create` scaffolded.
