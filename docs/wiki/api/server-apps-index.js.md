# server/apps-index.js

[API reference](Home.md) › Server

The page at `/apps/`: a list of the apps the development server
is serving (in `public/apps`, or `src/apps` with `--src`), with links to
each one. Only folders with an `index.html` are listed.

The page has no inline scripts or styles (its CSS is
`assets/css/apps-index.css`), so it works under a strict Content Security
Policy.

## Exports

### `escapeHtml(text)`

Escapes text for use in HTML (element content and quoted attributes).

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |

**Returns** `string`

<sub>`server/apps-index.js:21`</sub>

### `readDefaultApp(siteDir)`

Reads the default app's name from the site's `index.html`
(`<body data-app="...">`).

| Parameter | Type | Description |
| --- | --- | --- |
| `siteDir` | `string` | The folder being served (public or src). |

**Returns** `string\|null`

<sub>`server/apps-index.js:47`</sub>

### `readIcon(html, name)`

Reads the icon from an app's index.html (`<link rel="icon">`), as a path
relative to the apps folder. Only icons inside the app are used.

| Parameter | Type | Description |
| --- | --- | --- |
| `html` | `string` |  |
| `name` | `string` | The app's folder name. |

**Returns** `string`: e.g. `Todo/favicon.png`, or '' if there's none.

<sub>`server/apps-index.js:92`</sub>

### `readInstances(html)`

Whether a desktop opens the app in one window or in as many as the user
asks for, from `<meta name="moonsault-instances" content="single">` in its
index.html. Anything but "single" is "multiple" (the default).

| Parameter | Type | Description |
| --- | --- | --- |
| `html` | `string` |  |

**Returns** `('single'\|'multiple')`

<sub>`server/apps-index.js:120`</sub>

### `describeApp(html, name)`

Reads what an app says about itself in its index.html.

| Parameter | Type | Description |
| --- | --- | --- |
| `html` | `string` | The index.html's content. |
| `name` | `string` | The app's folder name. |

**Returns** `{title: string, description: string, icon: string, instances: string}`: `icon` is relative to the apps folder, or ''.

<sub>`server/apps-index.js:134`</sub>

### `listApps(appsDir, [defaultApp])`

Lists the apps in an apps folder.

| Parameter | Type | Description |
| --- | --- | --- |
| `appsDir` | `string` | e.g. public/apps. |
| `defaultApp` (optional) | `string\|null` | The default app's name, to mark it. |

**Returns** `Array.<{name: string, title: string, description: string, icon: string, url: string, instances: string, isDefault: boolean}>`: `icon` and `url` are relative to the apps folder.

<sub>`server/apps-index.js:161`</sub>

### `renderAppsPage(apps)`

Makes the `/apps/` page.

| Parameter | Type | Description |
| --- | --- | --- |
| `apps` | `object[]` | From listApps. |

**Returns** `string`: The HTML document.

<sub>`server/apps-index.js:194`</sub>

### `renderAppsJson(appsDir)`

The list of apps as JSON, for launchers such as the desktop app
(`apps/apps.json`). The build writes the same file into public/apps.

| Parameter | Type | Description |
| --- | --- | --- |
| `appsDir` | `string` | e.g. public/apps. |

**Returns** `string`

<sub>`server/apps-index.js:243`</sub>

### `start(app, siteDir, [options])`

Registers `/apps/apps.json` and, unless `html` is false, `/apps/` on the
server (`/apps` redirects to `/apps/`).

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `object` | The server's app (server/http-app.js). |
| `siteDir` | `string` | The folder being served (public or src). |
| `options` (optional) | `object` |  |
| `options.html` (optional) | `boolean` | Serve the `/apps/` HTML index page. Default: `true`. |

<sub>`server/apps-index.js:256`</sub>

## Inside the module

### `readText(html, pattern)`

Reads the text of the first match of a pattern, with whitespace tidied.

| Parameter | Type | Description |
| --- | --- | --- |
| `html` | `string` |  |
| `pattern` | `RegExp` | The text is in the first group. |

**Returns** `string`

<sub>`server/apps-index.js:35`</sub>

### `OLD_STARTER_DESCRIPTION`

The description every new app had before v.2.2.0, which says nothing about the app.

<sub>`server/apps-index.js:57`</sub>

### `decodeCodePoint(value, fallback)`

Converts a numeric code point to a character if valid, or returns the original entity.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `number` | Numeric code point. |
| `fallback` | `string` | Original entity text when out of range. |

**Returns** `string`

<sub>`server/apps-index.js:66`</sub>

### `decodeHtml(text)`

Decodes common HTML entities read from index.html so escaping them again
when rendering `/apps/` does not double-escape them.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |

**Returns** `string`

<sub>`server/apps-index.js:75`</sub>
