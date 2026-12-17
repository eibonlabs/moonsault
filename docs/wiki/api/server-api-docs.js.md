# server/api-docs.js

[API reference](Home.md) › Server

The API explorer at `/api/docs/`: every endpoint of every
app's backend services, with what it takes and sends back, and a form to
try it on the running server. No packages are needed.

Endpoints are described with `@endpoint` comments in the app's `api/`
folder (read by `server/doc-comments.js`), right above the route:

    /**
     * Gets one todo.
     *
     * @endpoint GET /api/todos/:id
     * @path {integer} id - The todo's id.
     * @response 200 {todo} The todo.
     * @response 404 {object} No todo has this id.
     *\/
    app.get(`/apps/${appName}/api/todos/:id`, (request, response) => { ... });

Paths are relative to the app; the explorer adds `/apps/APP_NAME`. The
comments are read again for every request, so a changed comment shows after
a reload, without restarting the server.

- `/api/docs/` is the explorer (its files are in `server/api-docs/`; no
  inline scripts or styles, so it works under a strict Content Security
  Policy).
- `/api/docs/endpoints.json` is what the explorer shows, by app.
- `/api/docs/openapi.json` is the same as an OpenAPI 3.1 document, for
  other tools.

## Exports

### `exampleFor(type, types, [depth])`

An example value for a type, to fill in the explorer's request body.

| Parameter | Type | Description |
| --- | --- | --- |
| `type` | `string` | e.g. `string`, `integer`, `todo`, `string[]`. |
| `types` | `Map<string, object>` | The app's types, by name. |
| `depth` (optional) | `number` | How deep in a type this is (types inside types stop after a few). Default: `0`. |

**Returns** `*`

<sub>`server/api-docs.js:71`</sub>

### `readApp(appsDirectory, appName)`

Reads the endpoints, types, and comment problems of one app.

| Parameter | Type | Description |
| --- | --- | --- |
| `appsDirectory` | `string` | The folder that holds the apps (src/apps). |
| `appName` | `string` | The app's folder name. |

**Returns** `{name: string, endpoints: object[], types: object[], problems: object[]}`

<sub>`server/api-docs.js:100`</sub>

### `readEndpoints(appsDirectory)`

Reads the endpoints of every app that has an `api/` folder. Apps with no
endpoints and no comment problems are left out.

| Parameter | Type | Description |
| --- | --- | --- |
| `appsDirectory` | `string` | The folder that holds the apps (src/apps). |

**Returns** `{apps: object[]}`: Each app from readApp, in order of name.

<sub>`server/api-docs.js:184`</sub>

### `toOpenApi(endpoints, origin)`

The endpoints as an OpenAPI 3.1 document, for tools that read one.

| Parameter | Type | Description |
| --- | --- | --- |
| `endpoints` | `{apps: object[]}` | From readEndpoints. |
| `origin` | `string` | The server's address, e.g. `http://127.0.0.1:8080`. |

**Returns** `object`

<sub>`server/api-docs.js:224`</sub>

### `start(app, options)`

Serves the API explorer at `/api/docs/`.

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `object` | The server's app (server/http-app.js). |
| `options` | `object` |  |
| `options.appsDirectory` | `string` | The folder that holds the apps (src/apps): their services always run from there. |

<sub>`server/api-docs.js:296`</sub>

## Inside the module

### `PAGE_DIR`

The explorer's own files: its page, script, and styles.

<sub>`server/api-docs.js:38`</sub>

### `serviceFiles(apiDir)`

Lists the JavaScript files in an app's `api/` folder and the folders in it.

| Parameter | Type | Description |
| --- | --- | --- |
| `apiDir` | `string` |  |

**Returns** `string[]`: Paths relative to the app, e.g. `api/services/todos.js`.

<sub>`server/api-docs.js:46`</sub>

### `summaryOf(text)`

The first sentence of a description, as an endpoint's summary.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |

**Returns** `string`

<sub>`server/api-docs.js:57`</sub>

### `schemaFor(type, appName, known)`

A type as an OpenAPI schema.

| Parameter | Type | Description |
| --- | --- | --- |
| `type` | `string` | e.g. `string`, `todo[]`, `Array<todo>`. |
| `appName` | `string` | Types are named after their app, so apps' types don't clash. |
| `known` | `Set<string>` | The app's type names. |

**Returns** `object`

<sub>`server/api-docs.js:204`</sub>
