# API Reference

Every module of moonsault, with its functions, classes, and types. These pages are made by `npm run docs` from the documentation comments in the source, so don't edit them: change the comments, then run `npm run docs`. [Documenting Code](../Documenting-Code.md) explains how to write the comments.

For the endpoints of your apps' backend services, open the API explorer at `/api/docs/` while the development server is running.

## Framework

The library every app imports (`src/lib`). It runs in the browser; `moonsault.js` is the entry point.

- [src/lib/moonsault.js](src-lib-moonsault.js.md): The framework's entry point, which every app loads.
- [src/lib/bind.js](src-lib-bind.js.md): Data binding: `bind(object, key, initialValue, ...targets)` shows a value in elements or passes it to callbacks whenever it changes.
- [src/lib/localize.js](src-lib-localize.js.md): Text in the app's language: `localize(element)` fills in the elements with `data-localize="key"` from `localization.js`, for the current language, and `resolveLanguage` finds the best language for a language code (`en-US` uses `en` when there's no `en-US`).
- [src/lib/message-protocol.js](src-lib-message-protocol.js.md): The messages that apps in windows and the desktop send each other with `postMessage` (see messages.js).
- [src/lib/messages.js](src-lib-messages.js.md): Messages between apps shown in a desktop's windows, and between those apps and the desktop.
- [src/lib/parser.js](src-lib-parser.js.md): Puts components on the page: their HTML (localized) and their CSS (as constructable stylesheets, added once for each kind of component, so they work under a strict Content Security Policy), and loads scripts.
- [src/lib/router.js](src-lib-router.js.md): Hash-based router.
- [src/lib/site-bar.js](src-lib-site-bar.js.md): `<m-site-bar>`: the bar across the top of moonsault's own pages on the development server (moonsault create, the list of apps, the wiki, and the API explorer).
- [src/lib/theme.js](src-lib-theme.js.md): The site's theme and its light and dark mode, for every app.
- [src/lib/utils.js](src-lib-utils.js.md): Small helpers shared by the framework: where an app's folder is, worked out from the address of the moonsault library.
- [src/lib/welcome.js](src-lib-welcome.js.md): The page shown when the site has no default app yet (a new copy of moonsault).
- [src/lib/window-layout.js](src-lib-window-layout.js.md): Where windows go: keeping them on the desktop, snapping them to its edges, and arranging them.
- [src/lib/windows.js](src-lib-windows.js.md): Windows for moonsault apps: `<m-desktop>`, an area that holds windows and keeps track of them; `<m-window>`, which puts any content in a window that can be moved, resized, minimized, maximized, and closed; and `<m-taskbar>`, which shows a desktop's windows.

## Server

The development server (`server/`), which serves the site, runs the apps' backend services, and hosts the wiki, the API explorer, and moonsault create. Node.js.

- [server/server.js](server-server.js.md): The development server (`npm run start`, or `npm run start:nobuild` to serve `src/` without a build), and production server (`npm run start:prod` / `node server/server.js --prod`).
- [server/http-app.js](server-http-app.js.md): moonsault's small web server, built on Node.js's `http` module, so the development server needs no packages.
- [server/api-docs.js](server-api-docs.js.md): The API explorer at `/api/docs/`: every endpoint of every app's backend services, with what it takes and sends back, and a form to try it on the running server.
- [server/app-services.js](server-app-services.js.md): Runs the apps' backend services (`src/apps/<app>/api/services.js`) on the development server.
- [server/apps-index.js](server-apps-index.js.md): The page at `/apps/`: a list of the apps the development server is serving (in `public/apps`, or `src/apps` with `--src`), with links to each one.
- [server/dev.js](server-dev.js.md): Runs the build (in watch mode) and the development server together, for `npm run start`.
- [server/doc-comments.js](server-doc-comments.js.md): Reads documentation comments (`/** ...
- [server/env.js](server-env.js.md): Loads settings for the development tools from `.env.local` and `.env` in the project root, using Node.js's built-in loader.
- [server/service-source.js](server-service-source.js.md): The rule for which files of an app stay on the server: its backend service code (the `.js` files in `apps/<app>/api/`) and its data (everything in `apps/<app>/data/`, where its services keep what they save).

## Build

The build that copies `src/` into `public/` (`build/`), and this reference. Node.js.

- [build/build.js](build-build.js.md): Builds `public/` from `src/`, for deploying to any web server.
- [build/build-config.js](build-build-config.js.md): The folders the build reads from and writes to.
- [build/build-tools.js](build-build-tools.js.md): Small helpers for the build, such as `debounce` for watch mode.
- [build/docs.js](build-docs.js.md): Makes moonsault's API reference (`npm run docs`): a Markdown page for each module of the framework, the server, the build, and the create tool, written into `docs/wiki/api/` from the modules' documentation comments and read in the wiki at `/wiki/`.
- [build/module-graph.js](build-module-graph.js.md): Reads the imports of ES modules, without running them.

## Create tool

moonsault create: the command line (`node create`), its menu, and the services behind the page at `/create`, the checker (Node.js), and the accessibility test and the previews (in the browser).

- [create/commands.js](create-commands.js.md): moonsault create's commands, for scripts and AI assistants:
- [create/index.js](create-index.js.md): moonsault create on the command line (`node create`).
- [create/create/api/services.js](create-create-api-services.js.md): The API behind moonsault create's page at `/create`: registers the apps, components, pages, themes, check, and install routes on the development server.
- [create/create/accessibility.js](create-create-accessibility.js.md): Accessibility testing for moonsault create's Validation tab.
- [create/create/previews.js](create-create-previews.js.md): The small previews in moonsault create's lists: each theme in its own colours, and each page and component of the chosen app.
- [create/create/app-frame.js](create-create-app-frame.js.md): Opens apps in frames for moonsault create: the accessibility test (`accessibility.js`) and the previews beside components and pages (`previews.js`).
- [create/create/inspect.js](create-create-inspect.js.md): Runs app previews (`previews.js`) and accessibility tests (`accessibility.js`) on the site origin (`PORT`), reporting results back to moonsault create on `CREATE_PORT` via origin-checked `postMessage`.
- [create/create/preview.js](create-create-preview.js.md): Hosts an app inside `#app` on the site origin (`PORT`) for moonsault create's Preview tab, relaying Back, Forward, Reload, and navigation state back to `CREATE_PORT` via origin-checked `postMessage`.
- [create/create/theme-editor.js](create-create-theme-editor.js.md): The live theme editor in moonsault create (`/create`): lets users inspect any theme in light and dark mode, tweak `--m-*` custom properties with live preview and contrast checking, save changes to user-created themes, or save any edited palette as a new theme (built-in themes cannot be overwritten).
- [create/create/api/services/apps.js](create-create-api-services-apps.js.md): moonsault create's routes for apps: list them, create one, delete one, make one the default, update a desktop app, and start and stop their backend services.
- [create/create/api/services/check-themes.js](create-create-api-services-check-themes.js.md): Checks the site's themes (`src/assets/themes/`) against the rules on the Making a Theme wiki page, without running them: the list in `themes.js`, the imports in `themes.css`, and each theme's CSS file.
- [create/create/api/services/check.js](create-create-api-services-check.js.md): Checks that an app is written the moonsault way: plain JavaScript modules and web components that run without a build, with no npm packages or other frameworks, no outside connections, and templates that work under a strict Content Security Policy.
- [create/create/api/services/components.js](create-create-api-services-components.js.md): moonsault create's routes for components: list an app's components and create one.
- [create/create/api/services/helpers.js](create-create-api-services-helpers.js.md): Shared helpers for the moonsault create GUI services and the moonsault create command line app.
- [create/create/api/services/install.js](create-create-api-services-install.js.md): Installs finished apps into `src/apps`: the ones in `examples/`, and the ones in the folders listed in `APP_SOURCES` (a cloned repository, a shared drive).
- [create/create/api/services/js-data.js](create-create-api-services-js-data.js.md): Reads plain JavaScript data modules (such as `localization.js` and `themes.js`) without executing any code.
- [create/create/api/services/pages.js](create-create-api-services-pages.js.md): moonsault create's routes for pages: list an app's pages and create one (adding its route to routes.js).
- [create/create/api/services/themes.js](create-create-api-services-themes.js.md): moonsault create's routes for the site's themes: list them with the theme check's result, and create one.
