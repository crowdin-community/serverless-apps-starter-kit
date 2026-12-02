# Crowdin server-side app

A server-side Crowdin app that Crowdin hosts for you. It starts as a sample machine translation engine. The app is a [Cloudflare Worker](https://developers.cloudflare.com/workers/) built with `createCloudflareWorker` from [`@crowdin/app-project-module`](https://www.npmjs.com/package/@crowdin/app-project-module), so there is no server to run and no Cloudflare account to set up.

Scaffolded from the `server-side-base` template of the [serverless apps starter kit](https://github.com/crowdin-community/serverless-apps-starter-kit). `create` deployed it as a machine translation engine that returns every string with the target language in front, as in `[uk] Hello`. Make the engine yours in `src/index.ts`: the first `pnpm run publish` installs the app in Crowdin. It has a settings page, which `pnpm exec crowdin-serverless-apps preview` then opens.

## Requirements

- Node.js `^22.19 || ^24`
- [pnpm](https://pnpm.io)
- A Crowdin or Crowdin Enterprise account

## Getting started

```bash
pnpm install
pnpm dev        # runs the app locally with wrangler
```

`pnpm dev` needs a `.dev.vars` file, which is not committed. Placeholder values are enough to open `/manifest.json` at the address it prints:

```txt
CROWDIN_CLIENT_ID=local
CROWDIN_CLIENT_SECRET=local
```

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Run the app locally with `wrangler dev` |
| `pnpm build` | Build the app and pack it into its app file, `dist/<app-name>.crowdinapp` |
| `pnpm run publish` | Build and deploy a new version of the app |
| `pnpm logs` | Show what the deployed app logged |
| `pnpm typecheck` | Type-check with `tsc --noEmit` |

Note the explicit `run` in `pnpm run publish`: plain `pnpm publish` invokes pnpm's built-in registry publish and never reaches the script.

`build`, `publish` and `logs` are commands of [`@crowdin/serverless-apps-cli`](https://www.npmjs.com/package/@crowdin/serverless-apps-cli), a dev dependency of the app; the [CLI reference](https://crowdin.github.io/serverless-apps/reference/cli-commands/) describes them in full.

A scope outside `project`, such as `tm` or `glossary`, is first added to the app's OAuth app in Crowdin. If `publish` asks for a token or a client secret, set it in your own terminal, never in a chat with an AI agent.

In a fresh clone of the app, `.env` is missing: run `pnpm exec crowdin-serverless-apps link` once and pick the app, then publish as usual.

To give the app to another Crowdin account, send its app file from `dist/`. An admin there installs it with `crowdin-serverless-apps install <file>`; see [share an app](https://crowdin.github.io/serverless-apps/development/sharing/).

## Changing the modules

Modules are properties of the configuration returned in `src/index.ts`. The template has three:

- `customMT` is the engine. Its `translate` function gets the strings and the target language, and returns one translation for each string. Call your translation service there.
- `profileResourcesMenu` and `organizationMenu` are the settings page, on crowdin.com and on Crowdin Enterprise. The form is drawn from `formSchema`.

An app of another type replaces them with its own modules. The [Crowdin Apps documentation](https://crowdin.github.io/app-project-module/) describes every module and its options. Routes of your own go in the `setup` option of `createCloudflareWorker`.

When the app is installed, run `pnpm exec crowdin-serverless-apps uninstall` before a publish that changes its modules or scopes: the publish installs the app again, with the new ones.

## Project layout

```
src/
  index.ts           # the app: configuration and modules
public/              # static files; add logo.png for the app logo
  assets/            # SDK UI files, generated (not committed)
wrangler.jsonc       # build and local-dev configuration
.env                 # ties this folder to the deployed app; written by create or link (not committed)
```
