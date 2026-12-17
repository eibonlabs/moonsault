# server/server.js

[API reference](Home.md) › Server

The development server (`npm run start`, or
`npm run start:nobuild` to serve `src/` without a build), and production
server (`npm run start:prod` / `node server/server.js --prod`). In
development, it serves the site, runs each app's backend services
(`api/services.js`), and hosts moonsault create on its own origin
(`CREATE_PORT`), separate from the site's (`PORT`), so apps on the site
cannot call `/create/api/*`. In production (`--prod`), it serves `public/`
and backend services without moonsault create, the wiki, or the API explorer.
Settings come from environment variables or `.env.local` / `.env`
(`HOST`, `PORT`, `CREATE_PORT`, `CSP`); see the Development Server and Security wiki page.

## Inside the module

### `hostNameFrom(header)`

Extracts the lowercase hostname from a Host header (handles IPv6 brackets).

| Parameter | Type | Description |
| --- | --- | --- |
| `header` | `string` |  |

**Returns** `string`

<sub>`server/server.js:58`</sub>

### `canonicalPath(requestPath)`

Decodes and normalizes a request path for prefix checks so URL-encoded
characters (`%61`) or repeated slashes (`//`) cannot bypass guards.

| Parameter | Type | Description |
| --- | --- | --- |
| `requestPath` | `string` |  |

**Returns** `string\|null`: Normalized path, or null on malformed encoding.

<sub>`server/server.js:74`</sub>

### `originForPort(req, targetPort)`

Builds the origin URL for another port on the same host the client used.

| Parameter | Type | Description |
| --- | --- | --- |
| `req` | `object` |  |
| `targetPort` | `number` |  |

**Returns** `string`

<sub>`server/server.js:89`</sub>

### `applySecurityMiddleware(targetApp)`

Applies shared Host/Origin checks, request logging, CSP, and server-only
path blocking to a server instance.

| Parameter | Type | Description |
| --- | --- | --- |
| `targetApp` | `object` |  |

<sub>`server/server.js:104`</sub>

### `queryOf(req)`

Extracts the query string (including `?`) from a request URL, if present.

| Parameter | Type | Description |
| --- | --- | --- |
| `req` | `object` | Incoming HTTP request. |

**Returns** `string`: The query string or an empty string.

<sub>`server/server.js:183`</sub>

### `redirectToCreate(req, res)`

Redirects requests for moonsault create on the site port to `CREATE_PORT`.

| Parameter | Type | Description |
| --- | --- | --- |
| `req` | `object` | Incoming HTTP request. |
| `res` | `object` | Outgoing HTTP response. |

<sub>`server/server.js:194`</sub>

### `listenOn(targetApp, listenPort, [onListening])`

Starts listening on a port and exits with a helpful message on EADDRINUSE.

| Parameter | Type | Description |
| --- | --- | --- |
| `targetApp` | `object` |  |
| `listenPort` | `number` |  |
| `onListening` (optional) | `Function` |  |

**Returns** `object`: The HTTP server.

<sub>`server/server.js:249`</sub>
