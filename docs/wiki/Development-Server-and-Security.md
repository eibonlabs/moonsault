`npm run start` runs moonsault's development server (built on Node.js, with no packages) at [http://localhost:8080](http://localhost:8080). It serves your built apps from `public/` (or `src/`, with `npm run start:nobuild`), runs each app's [backend services](Backend-Services.md), lists the apps it's serving at [`/apps/`](http://localhost:8080/apps/) (and as JSON at `/apps/apps.json`, for the [desktop](Desktop.md)), and hosts the moonsault create GUI at `/create`.

**This server is a development tool. Do not use it to host a public website.**

## Why

- **moonsault create can write files.** The `/create` GUI and its API create, install, and delete apps, create components and pages in your `src/` directory, start and stop backend services, and edit `src/index.html` and `routes.js`. It has no login.
- **Backend services run with your user's permissions.** Anything a service does (reading files, running commands), it does on your computer.

## Only Your Computer Can Connect (by Default)

The server listens on `127.0.0.1`, so only your own computer can reach it.

If you need to open it from another device on your network (for example, to test on a phone), set the `HOST` environment variable:

```
HOST=0.0.0.0 npm run start
```

On Windows PowerShell:

```
$env:HOST="0.0.0.0"; npm run start
```

Only do this on a network you trust, because anyone who can reach the server can use moonsault create.

## Settings

| Environment variable | Default | What it does |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | The address the server listens on (see above). |
| `PORT` | `8080` | The port the server listens on. |
| `CREATE_PORT` | `8081` (when `PORT=8080`, else `PORT + 2`) | The separate port/origin for moonsault create in development, so apps on `PORT` cannot call `/create/api/*`. |
| `CSP` | none | Sends a `Content-Security-Policy` header, to check your app under your site's policy. `CSP=strict` is short for `default-src 'self'`. See [Restricted and Offline Environments](Restricted-and-Offline-Environments.md#content-security-policy). |
| `APP_SOURCES` | none | More folders to install apps from, separated by commas. See [Installing an Application](Installing-an-Application.md#installing-from-your-own-folders). |

For example: `PORT=3000 CSP=strict npm run start:nobuild`.

### `.env.local` and `.env`

Settings can also go in a `.env.local` or `.env` file in the moonsault folder, one per line:

```
PORT=3000
CSP=strict
```

`.env.example` lists them all. The order of precedence is: variables set in the shell, then `.env.local`, then `.env`. Use `.env` for settings the whole team shares, and `.env.local` for your own (it isn't committed). The development server, the build, and the browser tests all read them, and [backend services](Backend-Services.md) can read their own settings (like a database address or a key) from `process.env`. Keep secrets there, never in an app's `config.js`, which is sent to browsers.

## Names Are Validated

moonsault create (both the GUI and the command line app) only accepts names that start with a letter and contain only letters and numbers, such as `TestApp`, `MyComponent`, or `Page2`. This keeps names safe to use as folder names, custom element names, CSS class names, and inside generated code like `routes.js`.

## Installed Apps Are Code

An app's backend service can do anything you can, and starts as soon as the app is installed, so only [install apps](Installing-an-Application.md#only-install-apps-from-people-you-trust) from people you trust. moonsault create only installs from `examples/` and the folders you list in `APP_SOURCES`, never from a path a page sends it, asks you to confirm for anything that isn't an example, and doesn't run an outside app's code while you're choosing.

## Deploying Safely

To put an app online, deploy the static contents of `public/` to a web server or hosting service, or run `npm run start:prod` (`node server/server.js --prod`) to serve `public/` and your apps' backend services with moonsault create, the wiki, and the API explorer disabled. See [Deployment](Deployment.md).

## Backend Service Code Stays on the Server

Backend services live in each app's `api` folder. The server refuses requests for `.js` files there, and the build doesn't copy them to `public/`, so their code doesn't reach the browser. The same rule is used for both (`server/service-source.js`), and it has tests.

## Content From Other Sites

Be careful with content you don't control. The [Markdown component](Examples-Markdown-Component.md) sanitizes the HTML it creates (it removes scripts, event handlers, `javascript:` links, and similar), but if you write your own component that inserts HTML from another site, sanitize it too. The Markdown component's `sanitize.js` can be reused for this.
