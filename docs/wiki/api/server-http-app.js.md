# server/http-app.js

[API reference](Home.md) › Server

moonsault's small web server, built on Node.js's `http`
module, so the development server needs no packages.

Apps' backend services get the `app` object in `start(app, appName)` and
register routes on it:

    app.get(`/apps/${appName}/api/items/:id`, (request, response) => {
        response.send({ id: request.params.id });
    });

**app**
- `app.get(path, handler)`, `app.post`, `app.put`, `app.patch`, `app.delete`:
  handle a method and path. `:name` in the path matches one segment, which is
  available as `request.params.name`. A trailing `/` is optional, and paths
  aren't case-sensitive. `get` also answers `HEAD`.
- `app.use([pathPrefix], handler)`: runs for every request (under the
  prefix, if given). Call `next()` to continue to the next handler.
- Handlers are `(request, response, next)`, and can be `async`. An error
  (thrown, rejected, or passed to `next(error)`) sends a 500 response.

**request** (Node.js's `http.IncomingMessage`, plus)
- `request.path`: the URL path, e.g. `/apps/Todo/api/todos/3`.
- `request.params`: the `:name` parts of the route, decoded.
- `request.query`: the URL parameters, e.g. `{ page: '2' }`.
- `request.body`: the parsed JSON body (`{}` when there isn't one, or it's `null`).
  Requests with `Content-Type: application/json` that aren't valid JSON get
  a 400 response; bodies over 1 MB get a 413.

**response** (Node.js's `http.ServerResponse`, plus)
- `response.status(code)`: sets the status; returns the response, so it can
  be chained: `response.status(404).send({ message: 'Not found' })`.
- `response.send(body)`: sends an object or array as JSON, a string as HTML
  (or the type set with `type`), or a Buffer as binary.
- `response.json(body)`: sends JSON.
- `response.sendStatus(code)`: sends just a status.
- `response.set(name, value)`: sets a header.
- `response.type(type)`: sets the Content-Type, e.g. `'json'`, `'html'`, or `'text/csv'`.
- `response.redirect([status,] url)`: redirects (302 by default).

## Exports

### `MAX_BODY_BYTES`

The largest JSON body that's accepted.

<sub>`server/http-app.js:48`</sub>

### `MIME_TYPES`

Content types by file extension (for static files and `response.type`).

<sub>`server/http-app.js:51`</sub>

### `createApp()`

Creates an app: register handlers on it, then call `listen`.

**Returns** `object`: The app.

<sub>`server/http-app.js:248`</sub>

### `serveStatic(root, [options])`

Serves the files in a directory. Paths that would leave the directory
(`..`, encoded or not, or symbolic links to elsewhere) and hidden files
(names starting with `.`) aren't served. A directory is served as its
`index.html`; without the trailing `/`, it redirects to it.

| Parameter | Type | Description |
| --- | --- | --- |
| `root` | `string` | The directory. |
| `options` (optional) | `object` |  |
| `options.allow` (optional) | `function(string): boolean` | Optional filter for resolved relative paths. |

**Returns** `Function`: A handler for `app.use`.

<sub>`server/http-app.js:411`</sub>

## Inside the module

### `contentTypeFor(type)`

Gives the Content-Type for a type given to `response.type`, or for a served file's extension.

| Parameter | Type | Description |
| --- | --- | --- |
| `type` | `string` | A file extension (`json`, `.html`) or a full type (`text/plain`). |

**Returns** `string`: The full type; `application/octet-stream` for an unknown extension.

<sub>`server/http-app.js:98`</sub>

### `compileRoute(route)`

Turns a route path like `/apps/:app/api/items/:id` into a regular
expression and the names of its parameters.

| Parameter | Type | Description |
| --- | --- | --- |
| `route` | `string` |  |

**Returns** `{pattern: RegExp, names: string[]}`

<sub>`server/http-app.js:112`</sub>

### `extendResponse(response)`

Adds moonsault's helpers to a response.

| Parameter | Type | Description |
| --- | --- | --- |
| `response` | `http.ServerResponse` |  |

<sub>`server/http-app.js:130`</sub>

### `readJsonBody(request)`

Reads and parses a JSON request body.

| Parameter | Type | Description |
| --- | --- | --- |
| `request` | `http.IncomingMessage` |  |

**Returns** `Promise.<{body: *, status: number, message: string}>`: (each field only when it applies)

<sub>`server/http-app.js:189`</sub>
