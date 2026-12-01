# Crowdin Serverless Apps Starter Kit

[![License](https://img.shields.io/github/license/crowdin-community/serverless-apps-starter-kit?cacheSeconds=3600)](LICENSE)

Starter templates for [serverless Crowdin apps](https://github.com/crowdin/serverless-apps): apps that Crowdin and Crowdin Enterprise run for you, with nothing to host or operate. A serverless app is either a client-side app, which runs in the browser inside the Crowdin UI, or a server-side app, which has code that runs on a server.

These templates are the ones scaffolded by the `create` command of [`@crowdin/serverless-apps-cli`](https://www.npmjs.com/package/@crowdin/serverless-apps-cli). You can also browse them here to see what a complete serverless app looks like end to end.

## What's inside

| Template | The app it starts | Built with |
|----------|-------------------|------------|
| [`templates/client-side-base`](templates/client-side-base) | A client-side app. Its sample is a projects dashboard | [`@crowdin/serverless-apps-sdk`](https://www.npmjs.com/package/@crowdin/serverless-apps-sdk). [`@crowdin/serverless-apps-cli`](https://www.npmjs.com/package/@crowdin/serverless-apps-cli) provides Vite, Tailwind CSS, Lingui, Biome, and the base tsconfig, so the project contains app code only |
| [`templates/server-side-base`](templates/server-side-base) | A server-side app. Its sample is a machine translation engine with a settings page | [`@crowdin/app-project-module`](https://www.npmjs.com/package/@crowdin/app-project-module). The app is a Cloudflare Worker that Crowdin hosts for you |

The **projects dashboard** fills the `organization-menu` and `profile-resources-menu` slots in the Crowdin UI: it lists project groups and projects, shows live translation progress per project, supports sorting and navigation through nested groups, and is localized with Lingui (English source, Japanese translation included). It adapts automatically to Crowdin (crowdin.com) vs Crowdin Enterprise.

The machine translation engine is yours to change in `src/index.ts`, or you replace its modules with others. Pick `server-side-base` when your app needs server-side logic, such as a machine translation engine, webhooks or custom file formats. The sections below describe the client-side template; the server-side template has its own layout, described in [its README](templates/server-side-base/README.md).

The folders `templates/projects-dashboard-cli` and `templates/projects-dashboard-standalone` are kept for earlier versions of the CLI, which download them. New apps start from `client-side-base`.

## Requirements

- Node.js `^22.19 || ^24`
- [pnpm](https://pnpm.io/)
- A [Crowdin](https://crowdin.com/) or [Crowdin Enterprise](https://crowdin.com/enterprise) account

## Quick start

The recommended way to start from these templates is the CLI: it scaffolds the project, installs its dependencies, builds it, registers the app in Crowdin, and links the folder to it:

```bash
npm install --global @crowdin/serverless-apps-cli

crowdin-serverless-apps login
crowdin-serverless-apps create my-app --template client-side-base
cd my-app
pnpm dev          # the app now runs live inside Crowdin with hot reload
pnpm run publish  # build, upload, and serve the app from Crowdin
```

To work on the templates in this repository directly, run `pnpm install` inside a template directory and use `crowdin-serverless-apps link` to connect it to an app registered in your Crowdin account.

## Commands

In the client-side template:

| Command | Description |
|---------|-------------|
| `pnpm dev` | Dev server on port 8080 (or the next free port) with hot reload; the app loads live inside Crowdin |
| `pnpm build` | Production build → `dist/`, packed as `dist/<app-name>.crowdinapp` (the manifest plus the build) |
| `pnpm run publish` | Build, send the app file to Crowdin, and switch the app to serve it |
| `pnpm extract` | Scan the source for translatable text and update `locales/*.po` |
| `pnpm lint` | Lint with Biome |
| `pnpm format` | Auto-format with Biome |
| `pnpm typecheck` | Type-check with `tsc --noEmit` |

Note the explicit `run` in `pnpm run publish`: plain `pnpm publish` invokes pnpm's built-in registry publish, which never reaches the script.

## Anatomy of the client-side template

```
manifest.json                    # app manifest: name, scopes, UI modules
src/
  index.tsx                      # entry: registers a module per manifest slot
  styles.css                     # Tailwind + SDK theme
  modules/dashboard/
    index.tsx                    # ModuleContract: mounts React with SDK providers
    app.tsx                      # the dashboard UI
locales/                         # Lingui .po catalogs (en-US source, ja-JP)
public/logo.svg                  # app logo referenced by the manifest
```

Key pieces of the SDK used by the sample app:

- `prepareOrganizationMenu` / `prepareProfileResourcesMenu`: register a module for a manifest slot
- `@crowdin/serverless-apps-sdk/api`: `createCrowdinClient()`, a pre-authenticated [Crowdin API client](https://www.npmjs.com/package/@crowdin/crowdin-api-client)
- `@crowdin/serverless-apps-sdk/react`: `useCrowdinContext()`, including the `isEnterprise` flag
- `@crowdin/serverless-apps-sdk/ui`: the UI component kit and theme
- `@crowdin/serverless-apps-sdk/i18n`: `AppI18nProvider`, wiring Lingui to the host locale
- `resize()` / `redirect()`: iframe-to-host interactions

## License

[MIT](LICENSE) © Crowdin
