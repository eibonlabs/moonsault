Moonsault apps are static files (HTML, CSS, and JavaScript), so they can be hosted by any web server or static hosting service.

## 1. Build

Run a one-time build:

```
npm run build:once
```

This copies `src/` into the `public` directory, ready to deploy. It needs no packages, and doesn't change your code: what runs in production is what you wrote. It:

- **leaves out backend service code** (the `.js` files in each app's `api/` folder);
- **adds `<link rel="modulepreload">` tags** to each app's `index.html` (and to the site's `index.html`, for the default app), listing every module the app imports, so the browser downloads them all at once instead of finding them one import at a time;
- **writes `apps/apps.json`**, the list of apps that a [desktop](Desktop.md) offers;
- **removes anything from `public/`** that's no longer in `src/`.

It exits when it's done. If the build fails, the exit code is non-zero, so it can be used in scripts and CI.

`npm run build` (which `npm run start` uses) does the same build, but then keeps running and rebuilds whenever files in `src/` change. Use it during development, not for deployment.

## 2. Copy `public/` to Your Server

Copy the contents of the `public` directory to your web server. What you'll deploy:

```
public/
  index.html         <- loads the default app
  favicon.png
  lib/moonsault.js   <- the moonsault library, shared by all apps
  assets/            <- framework-wide CSS
  apps/APP_NAME/     <- each app (app.js, index.html, assets, ...)
```

Things to know:

- **Keep the folder structure.** Apps import the shared library from `../../lib/moonsault.js`, and their own files with relative paths.
- **Compression:** files aren't minified. Turn on gzip or Brotli compression in your web server, which makes the biggest difference to download size.
- **Moonsault can be hosted in a sub directory**, e.g. `https://example.com/my-site/`.
- **Routing uses the URL hash** (`#/about`), so no server rewrite rules are needed.
- **Backend services are not included.** Their code isn't copied to `public/` (only data files in `api/`, like JSON, are). To run moonsault's Node.js backend services in production, see [Deploying with Backend Services](#deploying-with-backend-services-npm-run-startprod) below; otherwise, provide those endpoints from your real backend. This includes the services of apps you [installed](Installing-an-Application.md). See [Backend Services](Backend-Services.md).
- **Don't deploy the development server.** `npm run start` / `npm run server` runs the moonsault create tool, which can write files. Use `npm run start:prod` (`node server/server.js --prod`) if you want moonsault's server to host `public/` and your apps' backend services without moonsault create. See [Development Server and Security](Development-Server-and-Security.md).

## Content Security Policy

moonsault apps work under a strict policy (`node create check` finds anything that would be blocked). A good starting point for the header your web server sends:

```
Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
```

If a [desktop](Desktop.md) shows your apps in windows, use `frame-ancestors 'self'` instead (and add the desktop's address if it's on another server), since `'none'` stops apps being shown in the desktop's iframes.

Add sources if your app needs them, for example `connect-src` for an API on another server. See [Restricted and Offline Environments](Restricted-and-Offline-Environments.md#content-security-policy).

## Deploying Without a Build Step

Builds are optional. You can also copy the contents of the `src` directory to your server instead; it's what `npm run start:nobuild` serves while you develop. Without the build's preload tags, the browser finds an app's modules one import at a time, so the first load is a little slower.

If you copy `src` and have a [desktop](Desktop.md), also copy `public/apps/apps.json` from a build (or write the list yourself, in the same format): the desktop's launcher reads it.

If you copy `src`, leave out the `.js` files in each app's `api` directory. They're your [backend services](Backend-Services.md), and their code shouldn't be published. A build doesn't copy them to `public`.

## Deploying with Backend Services (`npm run start:prod`)

For restricted or on-premises environments where you want to serve your built apps together with their Node.js backend services (`src/apps/*/api/services.js`) with zero external dependencies:

1. Build the static site once:
   ```
   npm run build:once
   ```
2. Start the production server mode:
   ```
   CSP=strict HOST=0.0.0.0 PORT=8080 npm run start:prod
   ```

`npm run start:prod` (`node server/server.js --prod`) serves `public/` and runs each app's backend services (`src/apps/*/api/services.js` with persistent data in `src/apps/*/data/`), while **disabling** moonsault create (`/create` and `CREATE_PORT`), `/docs/`, `/wiki/`, and `/api/docs/`. Backend service source files and `data/` folders remain blocked (`403`).
