# create/create/api/services/check.js

[API reference](Home.md) › Create tool

Checks that an app is written the moonsault way: plain
JavaScript modules and web components that run without a build, with no
npm packages or other frameworks, no outside connections, and templates
that work under a strict Content Security Policy. Functions, methods, and
backend endpoints have documentation comments (see the Documenting Code
wiki page).

Used by `node create check`, `npm run check`, the create GUI, and the tests.
Every problem says what's wrong and how to fix it.

## Exports

### `readLibraries(appDir)`

Reads an app's list of third-party libraries (assets/lib/libraries.json):
an object with an entry for each file or folder in assets/lib, e.g.
{ "cesium": { "version": "1.148.1", "license": "Apache-2.0", "source": "...", "changes": "..." } }.

| Parameter | Type | Description |
| --- | --- | --- |
| `appDir` | `string` |  |

**Returns** `{libraries: object, error: (string\|null)}`: libraries is {} when there's no list.

<sub>`create/create/api/services/check.js:99`</sub>

### `listParts(appDir, type)`

Lists an app's components or pages, with what's needed to show each one.

| Parameter | Type | Description |
| --- | --- | --- |
| `appDir` | `string` | The app's directory. |
| `type` | `'components'\|'pages'` |  |

**Returns** `Array<{name: string, tag: string, module: string, route: (string\|null)}>`: The folder's name, the element its index.js defines, that file's path in the app, and, for a page, the route that shows it (null when none does).

<sub>`create/create/api/services/check.js:207`</sub>

### `checkApp(appDir, [options])`

Checks an app.

| Parameter | Type | Description |
| --- | --- | --- |
| `appDir` | `string` | The app's directory, e.g. src/apps/Todo. |
| `options` (optional) | `object` |  |
| `options.appName` (optional) | `string` | The name in index.html's data-app (defaults to the directory name). |
| `options.files` (optional) | `string[]` | The files to check, relative to the directory (defaults to all of them). |
| `options.runLocalization` (optional) | `boolean` | Check the text in localization.js, which means running it. `false` for an app that isn't trusted yet: Node.js's `vm` doesn't keep code from the computer. Default: `true`. |

**Returns** `Promise<{app: string, problems: object[], errors: number, warnings: number}>`

<sub>`create/create/api/services/check.js:248`</sub>

### `routesIn(source)`

Finds the routes a service registers: `app.get(path, ...)` and the like.
Paths are read from a string or template literal, or a constant holding
one (`const base = \`/apps/${appName}/api/todos\``), and made relative to
the app; routes whose path can't be worked out are left out.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | The service's source. |

**Returns** `Array<{method: string, path: string, index: number}>`: e.g. `{ method: 'GET', path: '/api/todos/:id' }`.

<sub>`create/create/api/services/check.js:684`</sub>

### `formatResult(result)`

Formats a check result as text for the terminal.

| Parameter | Type | Description |
| --- | --- | --- |
| `result` | `object` | From checkApp. |

**Returns** `string`

<sub>`create/create/api/services/check.js:784`</sub>

### `start(app)`

Registers the check endpoint used by the create GUI.

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `object` | The server's app (server/http-app.js). |

<sub>`create/create/api/services/check.js:804`</sub>

## Inside the module

### `REQUIRED_FILES`

Files every app needs.

<sub>`create/create/api/services/check.js:25`</sub>

### `STARTER_ICON`

The starter's generic icon, which new apps start with (create/Template/favicon.png).

<sub>`create/create/api/services/check.js:28`</sub>

### `linkedIcon(html)`

The icon index.html links to, as a path in the app, or null when it links none.

| Parameter | Type | Description |
| --- | --- | --- |
| `html` | `string` |  |

**Returns** `?string`: e.g. 'favicon.svg'; '' for an icon outside the app.

<sub>`create/create/api/services/check.js:36`</sub>

### `isStarterIcon(file)`

True if the file has the same bytes as the starter's icon.

| Parameter | Type | Description |
| --- | --- | --- |
| `file` | `string` | The file's path. |

**Returns** `boolean`: True if it's the starter's icon (false if either can't be read).

<sub>`create/create/api/services/check.js:53`</sub>

### `BUILD_ONLY`

Files that need a build step or a different toolchain.

<sub>`create/create/api/services/check.js:62`</sub>

### `FOREIGN`

Other frameworks and libraries that don't belong in a moonsault app.

<sub>`create/create/api/services/check.js:65`</sub>

### `isVendored(rel)`

Third-party ES modules copied into an app (like marked.esm.js) aren't
checked: name them *.esm.js or *.min.js, or put them in assets/lib.

| Parameter | Type | Description |
| --- | --- | --- |
| `rel` | `string` | Path relative to the app. |

**Returns** `boolean`

<sub>`create/create/api/services/check.js:83`</sub>

### `LIBRARY_DIR`

Where an app's third-party libraries go, and the file that lists them.

<sub>`create/create/api/services/check.js:86`</sub>

### `LIBRARY_FIELDS`

What each library in libraries.json must say.

<sub>`create/create/api/services/check.js:89`</sub>

### `lineAt(source, index)`

Gives the line a position in a text is on.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | The text. |
| `index` | `number` | The position (0-based). |

**Returns** `number`: The 1-based line number of a position.

<sub>`create/create/api/services/check.js:122`</sub>

### `listFiles(dir)`

Lists every file in a directory, relative to it, with forward slashes.

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` |  |

**Returns** `string[]`

<sub>`create/create/api/services/check.js:130`</sub>

### `countArguments(code, name)`

Counts the arguments of the first call to a function.

| Parameter | Type | Description |
| --- | --- | --- |
| `code` | `string` |  |
| `name` | `string` | Function name. |

**Returns** `number\|null`: The number of arguments, or null if it isn't called.

<sub>`create/create/api/services/check.js:142`</sub>

### `definedElementName(code)`

Reads the custom element name a component's index.js defines.

| Parameter | Type | Description |
| --- | --- | --- |
| `code` | `string` | Source without comments. |

**Returns** `string\|null`

<sub>`create/create/api/services/check.js:186`</sub>

### `NOT_RELATIVE`

A path that isn't relative: one made in code (`${...}`), a full address, one from the site's root, or a `#` in the page.

<sub>`create/create/api/services/check.js:220`</sub>

### `PAGE_RELATIVE`

Files and services loaded with a path relative to the page's address: in a template or from code.

<sub>`create/create/api/services/check.js:223`</sub>

### `PAGE_RELATIVE_CSS`

The same for url() in a component's css.js.

<sub>`create/create/api/services/check.js:229`</sub>

### `LOCALIZED_WITH_TAG`

An element with data-localize, up to the first tag inside it (or after it, when it can't have content).

<sub>`create/create/api/services/check.js:232`</sub>

### `VOID_ELEMENTS`

Elements that never have text, so data-localize does nothing on them.

<sub>`create/create/api/services/check.js:235`</sub>

### `routeKey(method, route)`

A route in a form that compares equal however it's written: lower case,
without a trailing `/`, and with every `:name` the same.

| Parameter | Type | Description |
| --- | --- | --- |
| `method` | `string` |  |
| `route` | `string` |  |

**Returns** `string`

<sub>`create/create/api/services/check.js:715`</sub>

### `checkDocs(files, read, report)`

Checks the documentation comments of an app's code: every function, class
method, and route has one, and each one can be read.

| Parameter | Type | Description |
| --- | --- | --- |
| `files` | `string[]` | The app's JavaScript files (relative paths), without third-party code. |
| `read` | `function(string): string` | Reads a file of the app. |
| `report` | `function(string, string, string, number, string): void` | Adds a problem (severity, rule, file, line, message). |

<sub>`create/create/api/services/check.js:725`</sub>

### `summarize(app, problems)`

Makes an app's check result: its problems and how many are errors and warnings.

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `string` | The app's name. |
| `problems` | `object[]` | The problems found. |

**Returns** `{app: string, problems: object[], errors: number, warnings: number}`

<sub>`create/create/api/services/check.js:771`</sub>
