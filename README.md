# MOONSAULT

A super lightweight framework for building applications with native web components and ES6 modules. Moonsault has a few goals:

1. Use native web technologies to create a framework for building applications. Nothing proprietary. Nothing special.
2. Allow individual applications within the framework to set up public APIs to allow for data sharing. Moonsault does not have restrictions on how data can be shared since any public method could be used to send data to another public method.
3. Pages and components are simple web components with their own public and private APIs.
4. ES6 modules and imports can be leveraged to split up the codebase into easy to manage parts.
5. Build processes are supported, but not required in order to facilitate deployment to any environment.

The framework has no dependencies and doesn't need a build. The development tools need only [Node.js](https://nodejs.org/) 20.19+ (no packages), nothing connects to the internet, and apps can run under a strict Content Security Policy. See [Restricted and Offline Environments](docs/wiki/Restricted-and-Offline-Environments.md).

Detailed information about the framework is in the wiki in [`docs/wiki/`](docs/wiki/Home.md). While the development server is running, you can read it at [http://localhost:8080/wiki/](http://localhost:8080/wiki/). It's also on [GitHub](https://github.com/eibonlabs/moonsault/wiki).

## Quick Start

No packages are needed. With [Node.js](https://nodejs.org/) 20.19 or newer:

```
npm run start        # build into public/, watch for changes, and serve at http://localhost:8080
```

Or, without a build:

```
npm run start:nobuild   # serve src/ directly at http://localhost:8080
```

A new copy of moonsault has no apps, so the first page you'll see is a welcome screen. Example apps (a Todo list, an Inventory tracker, Notes, Equipment Checkout, a Theme Gallery, and a Cesium command-and-control view) are in [`examples/`](examples/README.md): to try one, click **Install an App** in moonsault create, or run `node create install Todo`. You can install apps from your team's folders and repositories the same way (see [Installing an Application](docs/wiki/Installing-an-Application.md)).

`npm install` adds the tools for working on moonsault itself (linting and browser tests); nothing else needs a package. While the server runs, the wiki is at [http://localhost:8080/wiki/](http://localhost:8080/wiki/), with the API reference, and the API explorer for your apps' backend services is at [http://localhost:8080/api/docs/](http://localhost:8080/api/docs/).

[http://localhost:8080/apps/](http://localhost:8080/apps/) lists the apps you have. Go to [http://localhost:8080/create](http://localhost:8080/create) to create an app, or use the command line: `node create app MyApp --default` (`node create help` lists every command). New apps start small; add `--demo` to include the example pages, components, and services, or make a desktop that opens your apps in windows with `node create app Desktop --desktop --default`. Every app shares the site's theme, in light and dark mode (see the Theme page in the wiki).

| Command | What it does |
| --- | --- |
| `npm run start` | Build, watch, and run the development server |
| `npm run start:nobuild` | Run the development server on `src/`, with no build |
| `npm run start:prod` | Run the production server on `public/` and backend services (without `/create`, `/wiki/`, or `/api/docs/`) |
| `npm run build:once` | Build once into `public/` for deployment |
| `npm run check` | Check every app against the moonsault rules (see [Checking an Application](docs/wiki/Checking-an-Application.md)) |
| `npm test` | Unit tests (Node.js's built-in test runner) |
| `npm run test:browser` | Browser tests in Chromium and Firefox, with [Playwright](https://playwright.dev) (run `npx playwright install chromium firefox` once first) |
| `npm run lint` | Lint the framework and tooling |
| `npm run docs` | Write the API reference into the wiki (`docs/wiki/api`) from the documentation comments (see [Documenting Code](docs/wiki/Documenting-Code.md)) |

The development server can be configured with `HOST`, `PORT`, `CREATE_PORT`, `CSP`, and `APP_SOURCES`, in the environment or in a `.env.local` file (see `.env.example`). See [Development Server and Security](docs/wiki/Development-Server-and-Security.md).

**Using an AI assistant?** moonsault includes instructions that keep generated apps within the framework (no React, npm packages, or build tools mixed in). See [Building Apps with AI Assistants](docs/wiki/Building-Apps-with-AI-Assistants.md).

See [Deployment](docs/wiki/Deployment.md) before putting an app online.
