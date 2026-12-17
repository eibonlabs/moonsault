# server/app-services.js

[API reference](Home.md) › Server

Runs the apps' backend services (`src/apps/<app>/api/services.js`)
on the development server. Each app's service has its own set of routes, so
it can be started, stopped, and restarted while the server runs, without
touching the other apps'.

Services start with the server. One that's added later starts when
moonsault create installs or creates the app, or on the first request to the
app's `api/`; so does one that failed to start, once its code has changed. A
running service whose code changed keeps running as it was until it's
restarted, since only the developer knows when that's fine.

Stopping a service takes its routes away, lets the requests it's answering
finish, and calls the `stop` function its services.js may export, for what
only the service knows about: timers, connections, files still being written.

## Exports

### `apiRequestApp(requestPath)`

The app a request to an app's `api/` is for.

| Parameter | Type | Description |
| --- | --- | --- |
| `requestPath` | `string` | e.g. `/apps/Notes/api/notes` |

**Returns** `string\|null`: e.g. `Notes`, or null for other requests.

<sub>`server/app-services.js:35`</sub>

### `createAppServices(options)`

Creates the manager of the apps' backend services.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` | `object` |  |
| `options.appsDirectory` | `string` | Where the apps are (`src/apps`). |
| `options.patience` (optional) | `number` | How long to wait for requests to finish, and for a service's own start or stop (milliseconds). |
| `options.warn` (optional) | `function(string): void` | Writes to the terminal; console.warn by default. |

**Returns** `object`: `{ startAll, stopAll, start, stop, forget, status, handle, explain }`.

<sub>`server/app-services.js:117`</sub>

## Inside the module

### `API_REQUEST`

`/apps/<app>/api` and anything under it (app names as the create tool makes them).

<sub>`server/app-services.js:24`</sub>

### `DEFAULT_PATIENCE`

How long to wait for requests to finish, and for a service's own start or stop (milliseconds).

<sub>`server/app-services.js:27`</sub>

### `codeState(apiDirectory)`

Sums up a service's code (the `.js` files in the app's `api/` folder, with
their sizes and times), to tell whether it changed.

| Parameter | Type | Description |
| --- | --- | --- |
| `apiDirectory` | `string` | The app's `api/` folder. |

**Returns** `string`: The same text as long as the code is the same.

<sub>`server/app-services.js:52`</sub>

### `waitFor(promise, milliseconds)`

Waits for a promise, but not forever.

| Parameter | Type | Description |
| --- | --- | --- |
| `promise` | `*` | What to wait for (anything else counts as done). |
| `milliseconds` | `number` | How long to wait. |

**Returns** `Promise<boolean>`: True when it finished in time. Rejects if the promise does, in that time.

<sub>`server/app-services.js:82`</sub>

## Types

### `ServiceStatus` (`object`)

| Property | Type | Description |
| --- | --- | --- |
| `state` | `('none'\|'running'\|'changed'\|'stopped'\|'failed'\|'waiting')` | `none`: the app has no services.js. `changed`: running, but its code has changed since it started. `waiting`: not started yet; it starts on the first request to it. |
| `error` | `string` | Why it failed, or ''. |

<sub>`server/app-services.js:100`</sub>
