# server/service-source.js

[API reference](Home.md) › Server

The rule for which files of an app stay on the server: its
backend service code (the `.js` files in `apps/<app>/api/`) and its data
(everything in `apps/<app>/data/`, where its services keep what they save).
Neither may reach the browser: the build doesn't copy them to `public/`, and
the development server refuses to serve them. Both use this module, so they
always agree.

## Exports

### `isServiceSourceFile(fileName)`

Whether a file in an app's `api` folder is service code (never served or
copied) rather than data.

| Parameter | Type | Description |
| --- | --- | --- |
| `fileName` | `string` | A file name, e.g. `services.js` or `seed.json`. |

**Returns** `boolean`: True if it is service source code.

<sub>`server/service-source.js:42`</sub>

### `isServiceSourceRequest(requestPath)`

Returns true for requests for JavaScript files inside an app's `api`
directory (`apps/<app>/api/`).
The path is decoded and lower-cased first, the same way the static file
server sees it, so encoded characters (`services%2Ejs`) or different
casing can't get around the check. JSON, XML, and CSV files in api
directories are not service source.

| Parameter | Type | Description |
| --- | --- | --- |
| `requestPath` | `string` | The request path (without the query string). |

**Returns** `boolean`

<sub>`server/service-source.js:55`</sub>

### `isServiceSourcePath(filePath)`

Returns true for JavaScript files inside an app's `api` directory
(`apps/<app>/api/`), for a file path relative to `src/` or `public/` (not
URL-encoded). Used by the build.

| Parameter | Type | Description |
| --- | --- | --- |
| `filePath` | `string` | e.g. `apps/Todo/api/services.js`. |

**Returns** `boolean`

<sub>`server/service-source.js:74`</sub>

### `DATA_FOLDER`

The folder, in each app, where its backend services keep their data.

<sub>`server/service-source.js:82`</sub>

### `isAppDataPath(filePath)`

Returns true for anything inside an app's data folder (`apps/<app>/data/`),
for a path relative to `src/` or `public/`, or a request path (not
URL-encoded). A component or page named `Data` is not the data folder.

| Parameter | Type | Description |
| --- | --- | --- |
| `filePath` | `string` | e.g. `apps/Notes/data/1a2b.json`. |

**Returns** `boolean`

<sub>`server/service-source.js:92`</sub>

### `isServerOnlyPath(filePath)`

Returns true for files that stay on the server: service code and app data.
Used by the build, which doesn't copy them.

| Parameter | Type | Description |
| --- | --- | --- |
| `filePath` | `string` | A path relative to `src/` or `public/`. |

**Returns** `boolean`

<sub>`server/service-source.js:104`</sub>

### `isServerOnlyRequest(requestPath)`

Returns true for requests the server refuses: service code and app data.
The path is decoded and lower-cased first, so encoded characters or
different casing can't get around the check; badly encoded paths are
refused too.

| Parameter | Type | Description |
| --- | --- | --- |
| `requestPath` | `string` | The request path (without the query string). |

**Returns** `boolean`

<sub>`server/service-source.js:115`</sub>

## Inside the module

### `SOURCE_FILE`

File names that are service source code (or its source maps).

<sub>`server/service-source.js:14`</sub>

### `normalizeSegment(segment)`

Normalizes a single path segment for server-only checks: lowercases it,
strips Windows NTFS alternate data stream suffixes (`:stream`), and removes
trailing dots/spaces that NTFS silently ignores.

| Parameter | Type | Description |
| --- | --- | --- |
| `segment` | `string` |  |

**Returns** `string`

<sub>`server/service-source.js:24`</sub>

### `normalizeCheckPath(filePath)`

Normalizes slashes, `.`/`..` segments, and trailing slashes in a path so
non-canonical forms cannot bypass segment checks.

| Parameter | Type | Description |
| --- | --- | --- |
| `filePath` | `string` |  |

**Returns** `string`

<sub>`server/service-source.js:33`</sub>
