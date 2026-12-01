# Agent guide

`AGENTS.md` is a symlink to this file.

## What this app is

A server-side Crowdin app: a Cloudflare Worker built with `createCloudflareWorker` from `@crowdin/app-project-module/cloudflare` and hosted by Crowdin. There is no server to operate and no Cloudflare account to configure.

What the app does in Crowdin comes from SDK modules. The template is a sample machine translation engine, so that the app `create` deployed answers from the start. It has three modules in `src/index.ts`:

- `customMT`: `translate` returns every string with the target language in front, as in `[uk] Hello`. A real engine calls its translation service there and returns one translation for each string, in the same order.
- `profileResourcesMenu` and `organizationMenu`: the same settings form, in the Resources of a profile on crowdin.com and in the organization menu on Crowdin Enterprise. The SDK draws it from `formSchema` and saves what the person enters. The sample `translate` does not read these settings.

When the person wants another type of app (a webhook, a file format, a page elsewhere in Crowdin), replace these modules with the modules of that app. Before adding or changing a module, read its page in the SDK documentation: <https://crowdin.github.io/app-project-module/modules/> lists the modules. The exact fields of a module are in its types under `node_modules/@crowdin/app-project-module/out/modules/`.

## Commands

Node `^22.19 || ^24`, pnpm (`pnpm install` first).

```bash
pnpm dev          # runs the app locally with wrangler (see "Local run")
pnpm build        # builds the app and packs dist/<app-name>.crowdinapp
pnpm run publish  # builds and deploys a new version of the app
pnpm logs         # shows what the deployed app logged
pnpm typecheck    # tsc --noEmit
pnpm exec crowdin-serverless-apps manifest validate  # checks `scopes` against the Crowdin API calls in src/
pnpm exec crowdin-serverless-apps preview            # opens the page of a module in Crowdin
```

Run `publish` with the explicit `run`: plain `pnpm publish` triggers pnpm's built-in registry publish and never runs the script.

`build`, `publish` and `logs` are commands of `crowdin-serverless-apps`; each lists its options with `--help`. When one of them stops, it says why and what to do next: follow that message.

## Changing the app

A change is finished when the last step holds, not when the code compiles.

1. Edit `src/index.ts`. Done when `pnpm typecheck` passes.
2. Make `scopes` cover the Crowdin API calls of the code. Done when `manifest validate` reports no finding.
3. Run `pnpm run publish`. Done when it ends without an error and prints the app's address.
4. Open `/manifest.json` at that address. Done when it lists the modules and the scopes of this change.
5. Tell the person what to try in Crowdin, and pass on anything `publish` asked of them. Then run `pnpm logs`. Done when the requests of that try are in the logs without an error. A request can take a while to reach the logs, so look again before you conclude that it is missing.

`create` deployed the sample app and installed nothing in Crowdin. The first `publish` installs the app, and Crowdin refuses it there when a module is not valid: fix what the message names and publish again. After a later publish that changed the modules or the scopes, the person applies the update in the app's settings in Crowdin. Crowdin accepts an app only when it has a module, so the app always keeps at least one.

When the person removed the app in Crowdin and wants it back, run `pnpm run publish`: it installs the app again. Never run `install` without `--into` or `create` for that: each registers a second app.

## Scopes

`scopes` in `src/index.ts` is a plain list of `Scope` values written in place, because the build reads it from this file. Narrow it to what the code calls: `manifest validate` names a declared scope that no call uses.

A scope outside `project`, such as `application.storage` (Crowdin Storage), `tm` or `glossary`, is first added by the person to the app's OAuth app in Crowdin.

**Tokens and secrets are the person's.** An agent never asks for a token or a secret in chat and never types one into a command or a file.

## Local run

`pnpm dev` reads `CROWDIN_CLIENT_ID` and `CROWDIN_CLIENT_SECRET` from `.dev.vars`, which is not committed, and answers with an error when they are missing. The placeholder value `local` for both is enough to read `/manifest.json` and see what the app declares. An agent writes only such placeholders there.

## Architecture

- `src/index.ts` is the whole app. `createCloudflareWorker` takes a function from the environment to the app configuration (`name`, `identifier`, `clientId`, `clientSecret`, `scopes` and the modules) and, as its second argument, options. Routes of your own go in the `setup` option, which receives the Express `app` and `crowdinApp`.
- Crowdin opens a page of the app with `?jwtToken=<token>`. A page of your own reads that parameter and sends it on every request to the app's routes, as `?jwtToken=` or as `Authorization: Bearer`. The route calls `crowdinApp.establishCrowdinConnection({ authRequest: req, moduleKey })`, which finds the token in either place.
- `wrangler.jsonc` configures the build and the local run only. For the deployed app, Crowdin supplies what the file declares for local work (the database, the file storage, the assets, the variables) and the hostname, so the file has no `account_id`, `routes` or `triggers`.
- The app identifier reaches the code as the `APP_IDENTIFIER` variable, so keep `identifier: env.APP_IDENTIFIER`.
- Scheduled work goes through the SDK: call `crowdinApp.cron.schedule(expression, task)` in `setup`. Crowdin drives the schedule; the SDK documentation on background jobs has its limits on Workers.
- `public/` is the static assets directory. Keep its name and `assets.directory` in `wrangler.jsonc` as they are: the build expects them. `public/assets` holds the SDK's UI files; it is generated and not committed. The app logo is `public/logo.png`; without that file the SDK draws a letter logo from the app name.
- `.env` ties this folder to the deployed app. The CLI writes it and it is not committed, so keep it. In a fresh clone it is missing, and `publish` says so: `pnpm exec crowdin-serverless-apps link` writes it again for an app the account already has. Never run `create` for that, which registers a second app.
- Keep `package.json` dependencies to what the Worker imports. `wrangler` is a dev dependency of the project, so the build uses the version pinned here.

There are no tests.
