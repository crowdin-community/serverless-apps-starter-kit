# Agent guide

`AGENTS.md` is a symlink to this file.

## What this app is

A server-side Crowdin app: a Cloudflare Worker built with `createCloudflareWorker` from `@crowdin/app-project-module/cloudflare` and hosted by Crowdin. There is no server to operate and no Cloudflare account to configure.

What the app does in Crowdin comes from SDK modules. The template is a sample machine translation engine, so that the app `create` deployed answers from the start. It has three modules in `src/index.ts`:

- `customMT`: `translate` returns every string with the target language in front, as in `[uk] Hello`. A real engine calls its translation service there and returns one translation for each string, in the same order.
- `profileResourcesMenu` and `organizationMenu`: the same settings form, in the Resources of a profile on crowdin.com and in the organization menu on Crowdin Enterprise. The SDK draws it from `formSchema` and saves what the person enters. The sample `translate` does not read these settings.

When the person wants another type of app (a webhook, a file format, a page elsewhere in Crowdin), replace these modules with the modules of that app. Before adding or changing a module, read its page in the SDK documentation: <https://crowdin.github.io/app-project-module/modules/> lists every module with its configuration key and links to that page. The exact fields of a module are in the type of its key in `ClientConfig`, in `node_modules/@crowdin/app-project-module/out/types.d.ts`.

## Commands

Node `^22.19 || ^24`, pnpm (`pnpm install` first).

```bash
pnpm dev          # runs the app on this machine and installs it in Crowdin until it stops (see "Local run")
pnpm build        # builds the app and packs dist/<app-name>.crowdinapp
pnpm run publish  # builds and deploys a new version of the app
pnpm logs         # shows what the deployed app logged
pnpm typecheck    # checks src and ui
pnpm exec crowdin-serverless-apps manifest validate  # checks `scopes` against the Crowdin API calls in src/
pnpm exec crowdin-serverless-apps preview            # opens the page of a module in Crowdin
pnpm exec crowdin-serverless-apps uninstall          # removes the app from Crowdin
```

Run `publish` with the explicit `run`: plain `pnpm publish` triggers pnpm's built-in registry publish and never runs the script.

`dev`, `build`, `publish` and `logs` are commands of `crowdin-serverless-apps`; each lists its options with `--help`. When one of them stops, it says why and what to do next: follow that message.

## Changing the app

A change is finished when the last step holds, not when the code compiles.

1. Edit `src/index.ts`, and the pages in `ui`. Done when `pnpm typecheck` passes.
2. Make `scopes` cover the Crowdin API calls of the code. Done when `manifest validate` reports no finding.
3. When the change replaces the modules or changes what the app does, rewrite `README.md` and "What this app is" above. Done when both name every module of `src/index.ts` and nothing that the app no longer has.
4. Run `pnpm run publish`. When the app is installed and the change touches its modules or scopes, run `uninstall` before it. Done when it ends without an error and prints the app's address.
5. Open `/manifest.json` at that address. Done when it lists the modules and the scopes of this change.
6. Tell the person what to try in Crowdin, and pass on anything `publish` asked of them. Then run `pnpm logs`. Done when the requests of that try are in the logs without an error. A request can take a while to reach the logs, so look again before you conclude that it is missing.

`create` deployed the sample app and installed nothing in Crowdin: `publish` installs the app when it is not installed. Without `uninstall` before a publish that changes the modules or the scopes, Crowdin keeps the old ones. `uninstall` also removes what the person set up for the app in Crowdin, such as who can use it, so tell them first. Crowdin accepts an app only when it has a module, so the app always keeps at least one.

## Pages

A page of a module is a React file `ui/<name>.tsx` with a default export. The name is lowercase letters, digits and hyphens. The module takes the page as `uiPath: "ui/<name>"`, for example `projectTools: [{ uiPath: "ui/tools" }]`. `build` and `publish` make the page in `public/ui/<name>`.

- Components come from `@crowdin/serverless-apps-sdk/ui`. `ui/styles.css` gives them Tailwind and the Crowdin theme. The build imports it into every page.
- `useCrowdinContext`, `useTheme`, `useCrowdinEvent` and `appFetch` come from `@crowdin/app-project-module/ui`, never from `@crowdin/serverless-apps-sdk`. A page has no `AppUiProvider`.
- A page reads and writes data through a route of the app: `appFetch("/api/<route>")` sends the Crowdin JWT, and a middleware checks it as [Architecture](#architecture) shows.
- An editor panel learns its string from `useCrowdinEvent("string.change", handler)`. The event comes when the person moves to a string, not when the panel opens: until then, the panel asks them to pick one.
- Shared components go in a folder of `ui`, such as `ui/components`: each file directly in `ui` is a page.
- The text of a page has no translation catalogs: write it without Lingui macros.
- A settings form, and any field that takes a key, stays a `formSchema` form that the SDK draws.
- A page shows only inside Crowdin. Look at it after `pnpm run publish`, with `pnpm exec crowdin-serverless-apps preview`. While `pnpm dev` runs, the page of the local app shows a change after a reload.
- An app without a page keeps `ui` as it is: `pnpm typecheck` checks it.

## Scopes

`scopes` in `src/index.ts` is a plain list of `Scope` values written in place, because the build reads it from this file. Narrow it to what the code calls: `manifest validate` names a declared scope that no call uses.

Call Crowdin through the methods of the API client, such as `client.tasksApi.addTask(...)`: `manifest validate` reads those calls and does not see a request sent by its path. When a response has a field that its type lacks, cast the response and keep the call.

A scope outside `project`, such as `application.storage` (Crowdin Storage), `tm` or `glossary`, is first added by the person to the app's OAuth app in Crowdin.

**Tokens and secrets are the person's.** An agent never asks for a token or a secret in chat and never types one into a command or a file.

## Local run

`pnpm dev` is for a person who wants to try changes without publishing each one. It keeps running until it is stopped, so start it only when they ask for it, in a terminal that stays open.

- It needs a login (`crowdin-serverless-apps login`) and a folder linked to the app.
- While it runs, Crowdin has a second app with this app's name, whose identifier ends with `-dev`: that one runs on this machine. The published app is not touched.
- A change in `src` restarts the local app, and a change of its modules or scopes installs it in Crowdin again, with no `uninstall`. A change in `ui` shows after the page is reloaded in Crowdin.
- The first run creates an OAuth app named after the app, with `(dev)` at the end, and writes `CROWDIN_CLIENT_ID` and `CROWDIN_CLIENT_SECRET` to `.dev.vars`, which is not committed. Leave those two lines as they are, and never print them.
- Scheduled work does not run locally. Try it after `pnpm run publish`.
- Stopping it (Ctrl+C) removes the local app from Crowdin, with what the person set up for it there.

## Architecture

- `src/index.ts` is the whole app. `createCloudflareWorker` takes a function from the environment to the app configuration (`name`, `identifier`, `clientId`, `clientSecret`, `scopes` and the modules) and, as its second argument, options. Routes of your own go in the `setup` option, which receives the Express `app`, `crowdinApp` and `env`.
- A route of your own that a page calls takes the Crowdin JWT that `appFetch` sends. One middleware checks it for every route under `/api` and gives each the context and a Crowdin API client, and one handler after the routes answers for a route that throws:

  ```ts
  // in setup: ({ app, crowdinApp }) => { ... }
  // import type { CrowdinClientRequest } from "@crowdin/app-project-module";
  // import type { NextFunction, Request, Response } from "express";
  app.use("/api", crowdinApp.jwtMiddleware({ moduleKey: crowdinApp.getModuleKeys("projectTools") }));

  // a cast written inside a route does not compile when the path has a parameter
  const caller = (req: Request) => req as CrowdinClientRequest;

  app.get("/api/progress", async (req, res) => {
    const { crowdinContext, getClient } = caller(req);
    const client = await getClient();
    // crowdinContext.crowdinId is the organization;
    // crowdinContext.jwtPayload.context has project_id and user_id
    res.json(/* ... */);
  });

  app.use("/api", (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(error);
    res.status(500).json({ error: "Something went wrong" });
  });
  ```

  `moduleKey` names the modules whose pages may call the routes: `crowdinApp.getModuleKeys("<option>")` gives the keys of the modules under that option of the configuration, such as `"editorRightPanel"`, and a list of several options' keys lets the pages of all of them in. The middleware answers `403` itself when the JWT is missing, expired or from another module, so a route has no check and no `try` of its own: it catches only an error that the page explains to the person.
- What the app remembers goes in the SDK's store first: `metadataStore`, imported from `@crowdin/app-project-module`, has `saveMetadata({ id, metadata, crowdinId })`, `getMetadata(id)` and `deleteMetadata(id)`, with nothing to create. Every organization that has the app shares the ids, so put the organization in each one: it is `crowdinContext.crowdinId` in a route, `credentials.id` in `crowdinApp.forEachCrowdinConnection`, and `String(webhookContext.domain || webhookContext.organizationId)` in a webhook callback. A table of your own is for data that one value under an id does not fit: many rows that the app looks up by a field, sorts, pages through or counts, or a row that two requests may change at the same moment. A queue, a log and a history are examples. Declare it as `customTables: { schema: {}, d1Migrations: [{ name, run }] }` in the configuration, which creates it once, and query it through `env.DB`.
- `wrangler.jsonc` configures the build and the local run only. For the deployed app, Crowdin supplies what the file declares for local work (the database, the file storage, the assets, the variables) and the hostname, so the file has no `account_id`, `routes` or `triggers`.
- The app identifier reaches the code as the `APP_IDENTIFIER` variable, so keep `identifier: env.APP_IDENTIFIER`.
- Scheduled work goes through the SDK: call `crowdinApp.cron.schedule(expression, task)` in `setup`. Crowdin drives the schedule; the SDK documentation on background jobs has its limits on Workers.
- `public/` is the static assets directory. Keep its name and `assets.directory` in `wrangler.jsonc` as they are: the build expects them. `public/assets` holds the SDK's UI files, and `public/ui` the built pages; both are generated and not committed. The app logo is `public/logo.png`; without that file the SDK draws a letter logo from the app name.
- `.env` ties this folder to the deployed app. The CLI writes it and it is not committed, so keep it. In a fresh clone it is missing, and `publish` says so: `pnpm exec crowdin-serverless-apps link` writes it again for an app the account already has. Never run `create` for that, which registers a second app.
- Keep `package.json` dependencies to what the Worker imports. The packages of the pages (React, the UI kit, Tailwind) and `wrangler` are dev dependencies: the build bundles the pages, and it uses the `wrangler` version pinned here.
