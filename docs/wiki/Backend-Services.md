Each application can define backend services (API endpoints) that run on the moonsault development server. They are useful for mocking up endpoints while you build your front end, or for small amounts of server side logic during development.

**Static deployments don't include backend services.** If you deploy the static contents of `public/` to another web server (see [Deployment](Deployment.md)), these endpoints will not exist and must come from your real backend. To run moonsault's Node.js backend services in production alongside `public/`, use `npm run start:prod` (`node server/server.js --prod`), which disables moonsault create, `/apps/`, `/wiki/`, and `/api/docs/`.

## Where Services Live

A new app has an `api/services.js` that registers no routes yet. The helloWorld, helloWorldWithParams, and getContent services below come with the demo (`node create app NAME --demo`).

```
src/apps/APP_NAME/
  api/
    services.js          <- entry point, loaded by the server
    services/
      helloWorld.js      <- one file per service (a convention, not a requirement)
      helloWorldWithParams.js
      getContent.js
  data/                  <- what the services save (see Keeping Data, below)
```

When the server starts, it looks in every app in `src/apps/`, loads `api/services.js`, and calls its `start` function. Services run straight from `src/apps`: the build does not copy their code to `public/`, so it is never part of what you deploy. Other files in `api/` (like JSON mock data) are copied, so they can still be requested.

Services start with the server. See [Starting and Stopping Services](#starting-and-stopping-services) for what happens when you add, change, or stop one while the server runs.

## The `services.js` Contract

`services.js` must export a `start(app, appName, options)` function:

- `app` is the development server's app. Register your routes on it (see [The Server API](#the-server-api) below).
- `appName` is the name of your application's directory, e.g. `TestApp`.
- `options.dataDir` is the app's own data folder, `src/apps/APP_NAME/data` (an absolute path). Everything the app's services save goes in it; see [Keeping Data](#keeping-data). A service that saves nothing can leave this argument out.

```
const helloWorld = require('./services/helloWorld');
const helloWorldWithParams = require('./services/helloWorldWithParams');

const start = (app, appName) => {
    helloWorld.start(app, appName);
    helloWorldWithParams.start(app, appName);
    console.log(`started services for ${appName}`);
};

module.exports = { start };
```

### Stopping

If your service starts something that goes on by itself, also export `stop`. moonsault calls it when the service is stopped or restarted, when the app is deleted, and when the server exits with Ctrl+C. It can be `async`:

```
let timer;

const start = (app, appName) => {
    timer = setInterval(checkPrices, 60000);
    // ... routes
};

const stop = () => {
    clearInterval(timer);
};

module.exports = { start, stop };
```

Use it for timers (`setInterval`), watched files, connections to other systems, and files that are still being written (the Notes, Inventory, and Equipment Checkout examples wait for those). A service that only answers requests doesn't need it: moonsault takes its routes away, and lets the requests it's answering finish first. `node create check` warns (`service-stop`) about the common things that need a `stop`.

Don't count on it for anything that must happen: it isn't called if the server crashes or is killed, and moonsault waits for it for 5 seconds at most. Save data when it changes, not when the service stops.

## Starting and Stopping Services

You don't need to restart the server for a service:

| When you... | its service... |
| --- | --- |
| create or [install](Installing-an-Application.md) an app in moonsault create | starts straight away |
| add an app in a terminal, or copy its folder into `src/apps` | starts on the first request to its `api/` |
| fix a service that couldn't start | starts on the next request to its `api/`, once its code has changed |
| change a running service's code | keeps running as it was until you restart it: choose the app in moonsault create, and click **Restart Service** in its **Services** tab (or restart the server) |

In moonsault create (`/create`), an app's **Services** tab shows whether its service is running, with buttons to start, restart, and stop it. A restart loads the code in the app's `api/` folder again, and what the service kept in memory starts over. A stopped service stays stopped until you start it, or the server restarts.

When a service can't answer, because it's stopped, couldn't start, or its code changed since it started, requests to the app's `api/` that no route answered get a `503` reply saying which (`{ "message": "...", "service": "stopped" }`, or `"failed"` or `"changed"`), and the message appears once in the server's terminal. Other unanswered requests get a `404`.

## Writing a Service

By convention, every route for an app lives under `/apps/APP_NAME/api/`, so that apps don't collide with each other:

```
const start = (app, appName) => {
    app.get(`/apps/${appName}/api/helloWorld`, (request, response) => {
        response.send({ message: 'Hello World!' });
    });
};

module.exports = { start };
```

JSON request bodies are parsed for you, so a POST endpoint can read `request.body`:

```
const start = (app, appName) => {
    app.post(`/apps/${appName}/api/helloWorldWithParams`, (request, response) => {
        response.send({ message: request.body.newMessage });
    });
};

module.exports = { start };
```

## Keeping Data

**Everything an app's services save goes in the app's own `data` folder, `src/apps/APP_NAME/data/`, and nowhere else.** The server passes its path to `start` as `dataDir`.

**When.** Use it for anything a service writes and needs again after a restart: what people create in the app (notes, records), settings changed through the app, or a cache the service builds. It isn't for:

- data that ships with the app and is only read, like sample data to start from: keep that in `api/` (e.g. `api/seed.json`) and read it with `path.join(__dirname, ...)`;
- what belongs to one browser, like a remembered choice: `localStorage` in the app;
- secrets and server addresses: `.env.local` (see [Settings and Secrets](#settings-and-secrets)).

**Why.** An app is one folder: copying, moving, backing up, or deleting it takes its data along, and nothing it saves ends up among the framework's own files or in another app's way. moonsault treats the folder as the app's private data:

- the server never serves it (any request inside `apps/APP_NAME/data/` gets `403 Forbidden`, in any encoding or casing);
- the build never copies it to `public/`, and saving to it doesn't trigger a rebuild;
- `node create check` doesn't check what's in it, and warns (`data-dir`) when service code writes files without using `dataDir`;
- git ignores it (`src/apps/*/data/` and `examples/*/data/` are in `.gitignore`), so real data isn't committed by accident;
- `node create app Desk --desktop --update` backs the whole app up, data included, and leaves `data/` alone.

**How.** The folder doesn't exist until something is saved, so create it first. Only ever write inside it, with `path.join(dataDir, ...)`, and check any name that comes from a request before it becomes part of a file name. Writing to a temporary file and renaming it means a crash never leaves a half-written file:

```
const fs = require('fs');
const path = require('path');

const start = (app, appName, { dataDir }) => {
    const file = path.join(dataDir, 'settings.json');
    let settings = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { theme: 'light' };

    app.get(`/apps/${appName}/api/settings`, (request, response) => {
        response.send(settings);
    });

    app.put(`/apps/${appName}/api/settings`, async (request, response) => {
        settings = { ...settings, ...request.body };
        await fs.promises.mkdir(dataDir, { recursive: true });
        await fs.promises.writeFile(`${file}.tmp`, JSON.stringify(settings, null, 2));
        await fs.promises.rename(`${file}.tmp`, file);
        response.send(settings);
    });
};

module.exports = { start };
```

When `services.js` starts other files, pass `dataDir` on (`notes.start(app, appName, { dataDir })`). For more than one kind of data, use a file or a sub-folder for each (`data/notes/`, `data/inventory.json`). The Notes example (`examples/Notes`) keeps one file per note in `data/notes/`, and Inventory (`examples/Inventory`) keeps `data/inventory.json`, which starts as a copy of its sample data; stop the service, delete it, and start the service to start again.

When running moonsault's server (development or `npm run start:prod`), the data stays in `src/apps/APP_NAME/data/`, even when serving the built `public/`. To start an app fresh, stop its service in moonsault create, delete its `data` folder, and start it again.

## The Server API

The development server is moonsault's own small web server (`server/http-app.js`), built on Node.js's `http` module, so it needs no packages. Services use these:

| | |
| --- | --- |
| `app.get(path, handler)`, `app.post`, `app.put`, `app.patch`, `app.delete` | Handle a method and path. `:name` in the path matches one segment: `/apps/${appName}/api/items/:id`. A trailing `/` is optional, and paths aren't case-sensitive. `get` also answers `HEAD` requests. |
| `app.use([pathPrefix], handler)` | Runs for every request (under the prefix, if given), before the handlers registered after it. Call `next()` to continue. |
| `handler(request, response, next)` | Can be `async`. If it throws (or its promise is rejected, or it calls `next(error)`), the server logs the error and sends a 500. |
| `request.params` | The `:name` parts of the path, decoded: `request.params.id`. |
| `request.query` | The URL parameters: `?page=2` gives `{ page: '2' }`. |
| `request.body` | The parsed JSON body, or `{}` (also for `null`). Bodies that aren't valid JSON get a 400 response, and bodies over 1 MB get a 413, before your handler runs. Only JSON is read; see [File Uploads](#file-uploads). |
| `request.path`, `request.method`, `request.headers` | The path (without the query), the method, and the headers. |
| `response.status(code)` | Sets the status. Returns the response, so calls can be chained: `response.status(404).send({ message: 'Not found' })`. |
| `response.send(body)` | Sends an object or array as JSON, a string as HTML (or the type set with `type`), or a Buffer as binary. |
| `response.json(body)` | Sends JSON. |
| `response.sendStatus(code)` | Sends just a status, e.g. `response.sendStatus(204)`. |
| `response.set(name, value)` | Sets a header. |
| `response.type(type)` | Sets the content type: `'json'`, `'html'`, `'txt'`, `'csv'`, or a full type like `'text/csv'`. |
| `response.redirect([status,] url)` | Redirects (302 unless you give a status). |

`request` and `response` are Node.js's own [`IncomingMessage`](https://nodejs.org/api/http.html#class-httpincomingmessage) and [`ServerResponse`](https://nodejs.org/api/http.html#class-httpserverresponse), so their standard methods (like `response.setHeader` and `response.end`) work too.

Services need only Node.js's own modules (`fs`, `path`, `crypto`, ...). `node create check` points out services that `require` an npm package.

### File Uploads

The server only reads JSON bodies. Any other body (a form sent as `FormData`, or a file) is discarded before your handler runs: `request.body` is `{}`, and there's nothing left to read from `request`. A small file can be sent inside JSON as base64, up to about 700 KB, since the whole body is limited to 1 MB; the service turns it back into a file with `Buffer.from(request.body.content, 'base64')`. A photo can be made smaller in the browser first, as the EquipmentCheckout example does (`components/PhotoPicker`). Other large uploads need your real backend.

## Calling a Service From a Component

Use `moonsault.currentAppPath`, which already points at `/apps/APP_NAME/`, so the same code works whether the app is the default app or opened through `/apps/APP_NAME`:

```
const response = await fetch(`${moonsault.currentAppPath}api/helloWorld`);
const data = await response.json();
console.log(data.message); // Hello World!
```

```
const response = await fetch(`${moonsault.currentAppPath}api/helloWorldWithParams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newMessage: 'Hi there!' })
});
```

## The API Explorer

While the server is running, [http://localhost:8080/api/docs/](http://localhost:8080/api/docs/) shows the backend services of your apps, one app at a time (choose it in the list at the top of the sidebar, or **All apps** to filter every app's endpoints at once): what each endpoint does, the parameters and body it takes, and what it sends back. Each one has a form to try it: fill in the parameters (the body starts with an example), send the request, and see the status, how long it took, the headers, and the response. It also shows the same request as a `curl` command. Requests go to this server, so trying an endpoint that changes data really changes it.

Describe every endpoint with a documentation comment right above its route. Write the path relative to the app (`/api/...`), the same way as in the route; moonsault adds `/apps/APP_NAME` for you:

```
/**
 * Adds a todo.
 *
 * @endpoint POST /api/todos
 * @body {string} title - What to do (1 to 80 characters).
 * @response 201 {todo} The new todo.
 * @response 400 {object} The title is missing or too long: { message }.
 */
app.post(`/apps/${appName}/api/todos`, (request, response) => {
```

`@path`, `@query`, and `@body` describe what the endpoint takes, and `@response` what it sends back for each status. Describe the objects your endpoints use once, with `@typedef`, and use their names (`todo`, or `todo[]` for a list). [Documenting Code](Documenting-Code.md) has all the tags.

The comments are read again each time the page loads, so a changed comment shows after a reload, without restarting the server. `node create check` warns about routes that have no comment. The explorer works under a strict Content Security Policy, and needs no packages.

The same endpoints are at `/api/docs/endpoints.json`, and as an [OpenAPI](https://spec.openapis.org/oas/v3.1.0) 3.1 document at `/api/docs/openapi.json`, for tools that read one.

## Things to Know

- **Your service source code is not served to the browser.** It isn't copied to `public/`, and the server also returns `403 Forbidden` for any request for a `.js`, `.cjs`, or `.mjs` file (or its `.map`) inside an app's `apps/APP_NAME/api/` directory (a component named `Api` is not affected). Because of this, don't end an endpoint's URL with `.js`.
- **Static data files are served.** JSON, XML, and CSV files placed in an app's `api` directory are copied to `public/` and can be requested directly, which is handy for mock data.
- **Reading files from a service.** A service can read files next to it with `__dirname`, e.g. `path.join(__dirname, '../seed.json')`. Because services run from `src/apps`, these are the files in `src/apps`. Files it writes go in the app's data folder instead (see [Keeping Data](#keeping-data)).
- **The data folder is private.** Nothing in `src/apps/APP_NAME/data/` is served or built, so an app can't link to it; a service sends what the browser should see.
- **The development server is not a production server.** By default it only accepts connections from your own computer and hosts moonsault create. To serve `public/` and backend services in production without dev tools, use `npm run start:prod` (see [Deployment](Deployment.md#deploying-with-backend-services-npm-run-startprod) and [Development Server and Security](Development-Server-and-Security.md)).

## Settings and Secrets

Services can read settings from `process.env`, which includes anything in the project's `.env.local` and `.env` files (see [Development Server and Security](Development-Server-and-Security.md#envlocal-and-env)). Use it for database addresses, keys, and other secrets. They stay on the server; don't put them in an app's `config.js`, which is sent to browsers.
