# create/create/api/services/helpers.js

[API reference](Home.md) › Create tool

Shared helpers for the moonsault create GUI services and the
moonsault create command line app. All file system writes made by the create
tools go through these functions so that names are validated in one place.

## Exports

### `normalizeName(value)`

Turns user input into a candidate name: converts to a string, trims it and
removes spaces.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `*` | Raw user input. |

**Returns** `string`

<sub>`create/create/api/services/helpers.js:50`</sub>

### `isValidName(name)`

Whether a name can be used for an app, page, or component: a letter, then
letters and numbers.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | Name to check. |

**Returns** `boolean`: True when the name is safe to use.

<sub>`create/create/api/services/helpers.js:64`</sub>

### `invalidNameMessage(kind)`

The message shown when a name breaks the naming rules.

| Parameter | Type | Description |
| --- | --- | --- |
| `kind` | `string` | What is being named, e.g. 'application'. |

**Returns** `string`: A user facing explanation of the naming rules.

<sub>`create/create/api/services/helpers.js:72`</sub>

### `capitalizeFirstLetter(string)`

Returns the string with its first character capitalised.

| Parameter | Type | Description |
| --- | --- | --- |
| `string` | `string` | The input string. |

**Returns** `string`

<sub>`create/create/api/services/helpers.js:81`</sub>

### `listDirectories(dir)`

Lists the sub directories of a directory. Returns an empty array when the
directory does not exist.

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` | Directory to read. |

**Returns** `string[]`

<sub>`create/create/api/services/helpers.js:95`</sub>

### `appExists(appName)`

Whether an app with this name exists.

| Parameter | Type | Description |
| --- | --- | --- |
| `appName` | `string` | Application name. |

**Returns** `boolean`: True when the name is valid and the app exists in src/apps.

<sub>`create/create/api/services/helpers.js:108`</sub>

### `isCopying()`

Whether an app is being copied into src/apps. The build asks the server
this (`/create/api/apps/copying`), so it doesn't build a half-copied app.

**Returns** `boolean`: True while whileCopying is running something.

<sub>`create/create/api/services/helpers.js:132`</sub>

### `whileCopying(copy)`

Runs something that copies an app into src/apps, with isCopying true meanwhile.

| Parameter | Type | Description |
| --- | --- | --- |
| `copy` | `function(): Promise<*>` | Does the copying. |

**Returns** `Promise<*>`: What `copy` gives.

<sub>`create/create/api/services/helpers.js:140`</sub>

### `createApp(name, [options])`

Creates a new application by copying the template into src/apps. With
`demo`, the demo pages, components, and services in create/Demo are copied
over it (some of them replace template files, such as routes.js). With
`desktop`, create/Desktop is copied over it instead: a desktop that opens
the site's apps in windows. A desktop doesn't use the starter's Header,
Footer, Home, Error, or favicon.png, so they're removed.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | A valid application name. |
| `options` (optional) | `object` |  |
| `options.demo` (optional) | `boolean` | Include the demo. Default: `false`. |
| `options.desktop` (optional) | `boolean` | Make a desktop app (not with demo). Default: `false`. |
| `options.appsDir` (optional) | `string` | Where to create the app (src/apps by default; tests use a temporary folder). |

**Returns** `Promise<void>`

**Throws** `Error`: If the name isn't valid, or both `demo` and `desktop` are given. Copying fails if the app's folder already exists.

<sub>`create/create/api/services/helpers.js:166`</sub>

### `isDesktopApp(name, [options])`

True if the app is a desktop (made with `desktop`).

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The app's name. |
| `options` (optional) | `object` |  |
| `options.appsDir` (optional) | `string` | src/apps by default. |

**Returns** `boolean`

<sub>`create/create/api/services/helpers.js:212`</sub>

### `deleteApp(name, [options])`

Takes an app out of src/apps, with everything its services saved, by moving
it to backups/. If it's the default app, the site has none afterwards (it
shows the welcome page). Stop its backend service first.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The app's name. |
| `options` (optional) | `object` |  |
| `options.appsDir` (optional) | `string` | Where the app is (src/apps by default; tests use a temporary folder). |
| `options.backupsDir` (optional) | `string` | Where it goes (backups by default). |
| `options.indexFile` (optional) | `string` | The site's index.html (src/index.html by default). |
| `options.now` (optional) | `Date` | The time in the backup's name. |

**Returns** `Promise<{backup: string, wasDefault: boolean}>`: Where the app is now, and whether it was the default app.

**Throws** `Error`: If the app doesn't exist or couldn't be moved (it's still in src/apps then).

<sub>`create/create/api/services/helpers.js:246`</sub>

### `updateDesktop(name, [options])`

Brings a desktop app up to date with create/Desktop: its code (app.js,
routes.js, apps.js, layout.js, the Desktop page, the launcher, the clock)
is replaced with the current version, and the starter files a desktop
doesn't use are removed. The developer's own files are kept: config.js,
localization.js, index.html, and assets/css/app.css (the result lists the
ones that differ from the current version, to compare by hand), and any
other file in the app. If anything is going to change, a copy of the whole
app is made in backups/ first.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The desktop app's name. |
| `options` (optional) | `object` |  |
| `options.appsDir` (optional) | `string` | src/apps by default. |
| `options.backupsDir` (optional) | `string` | backups/ by default. |
| `options.now` (optional) | `Date` | For the backup's name. |

**Returns** `Promise<{backup: string\|null, updated: string[], added: string[], removed: string[], keptDifferent: string[]}>`: Paths are relative to the app; `backup` is the backup's folder (null if nothing changed).

**Throws** `Error`: If the app doesn't exist or isn't a desktop app.

<sub>`create/create/api/services/helpers.js:292`</sub>

### `describeDesktopUpdate(name, result)`

What updating a desktop changed, for people to read.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The app's name. |
| `result` | `object` | From helpers.updateDesktop. |

**Returns** `string`

<sub>`create/create/api/services/helpers.js:348`</sub>

### `toKebabCase(name)`

Converts a name to the form used in custom element names and routes:
`TodoList` becomes `todo-list`, `HTMLParser` becomes `html-parser`, and
`Page2` becomes `page2`.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | A valid name. |

**Returns** `string`

<sub>`create/create/api/services/helpers.js:380`</sub>

### `tagName(type, name)`

The custom element name for a component or page.

| Parameter | Type | Description |
| --- | --- | --- |
| `type` | `'components'\|'pages'` | Component or page. |
| `name` | `string` | A valid name. |

**Returns** `string`: The custom element name, e.g. `c-todo-list` or `p-about`.

<sub>`create/create/api/services/helpers.js:392`</sub>

### `partWithSameTag(type, appName, name, [appsDir])`

Finds an existing component or page in an app that would produce the same
custom element tag name (e.g. `HTMLParser` and `HtmlParser` both produce
`<c-html-parser>`).

| Parameter | Type | Description |
| --- | --- | --- |
| `type` | `'components'\|'pages'` | Component or page. |
| `appName` | `string` | Existing application name. |
| `name` | `string` | Candidate component or page name. |
| `appsDir` (optional) | `string` | src/apps by default. |

**Returns** `string\|null`: The existing folder name, or null if none collides.

<sub>`create/create/api/services/helpers.js:405`</sub>

### `routeFor(name)`

The route for a page.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | A valid page name. |

**Returns** `string`: The page's route, e.g. `#/todo-list`.

<sub>`create/create/api/services/helpers.js:417`</sub>

### `createFromTemplate(type, appName, name)`

Copies the component or page template files into place and replaces the
template placeholders with the new name.

| Parameter | Type | Description |
| --- | --- | --- |
| `type` | `'components'\|'pages'` | What to create. |
| `appName` | `string` | Existing application name. |
| `name` | `string` | A valid component or page name. |

**Returns** `Promise<void>`

<sub>`create/create/api/services/helpers.js:428`</sub>

### `findClosingBrace(source, open)`

Finds the `}` that closes the `{` at `open`, skipping strings and comments.
Also returns the position of the last character inside the braces that
isn't whitespace or part of a comment.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | JavaScript source. |
| `open` | `number` | Position of a `{`. |

**Returns** `{close: number, lastCode: number}\|null`

<sub>`create/create/api/services/helpers.js:457`</sub>

### class `RoutesFileError`

Error thrown when routes.js can't be updated automatically.

<sub>`create/create/api/services/helpers.js:507`</sub>

### `addRouteToSource(source, name)`

Returns the source of a routes.js file with an import and a route added for
a new page. The file isn't changed if it can't be understood; a
RoutesFileError explains what to add by hand instead.

Works with single or double quotes, with or without a trailing comma, and
with comments and other exports in the file.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | Current routes.js source. |
| `name` | `string` | A valid page name. |

**Returns** `string`: The updated source.

**Throws** `RoutesFileError`: If `const routes = { ... }` can't be found, or the page's route is already there.

<sub>`create/create/api/services/helpers.js:523`</sub>

### `createPage(appName, name)`

Creates a page from the template and adds it to the app's routes.js.
routes.js is checked first, so nothing is created if it can't be updated.

| Parameter | Type | Description |
| --- | --- | --- |
| `appName` | `string` | Existing application name. |
| `name` | `string` | A valid page name. |

**Returns** `Promise<{route: string, tag: string}>`: The page's route and custom element name.

**Throws** `RoutesFileError`: If routes.js can't be updated; the message says how to add the page by hand.

<sub>`create/create/api/services/helpers.js:581`</sub>

### `setDefaultApp(appName)`

Sets the default application in src/index.html. Only the <body> tag is
changed: its `class` and `data-app` become the app's name.

| Parameter | Type | Description |
| --- | --- | --- |
| `appName` | `string` | Existing application name. |

**Returns** `Promise<void>`

**Throws** `Error`: If the app doesn't exist, or src/index.html has no `<body>` tag.

<sub>`create/create/api/services/helpers.js:615`</sub>

### `sendResult(response, status, message, [data])`

Sends a JSON result. The status is set both as the HTTP status and in the
body, because the create GUI reads it from the body.

| Parameter | Type | Description |
| --- | --- | --- |
| `response` | `object` | The response (server/http-app.js). |
| `status` | `number` | HTTP status code. |
| `message` | `string` | Message for the user. |
| `data` (optional) | `*` | Optional data. |

<sub>`create/create/api/services/helpers.js:645`</sub>

### class `ThemesFileError`

Thrown when themes.js or themes.css can't be changed safely; the message says what to add by hand.

<sub>`create/create/api/services/helpers.js:654`</sub>

### `BUILT_IN_THEMES`

Built-in themes shipped with moonsault; the GUI editor protects them from being overwritten.

<sub>`create/create/api/services/helpers.js:693`</sub>

### `readThemeValues(themeName, [options])`

Reads a theme's effective custom property values (Default merged with the
theme's own overrides) for `shared`, `light`, and `dark`.

| Parameter | Type | Description |
| --- | --- | --- |
| `themeName` | `string` | Kebab-case theme name (e.g. `default`, `slate`). |
| `options` (optional) | `object` |  |
| `options.themesDir` (optional) | `string` | src/assets/themes by default. |
| `options.defaultCss` (optional) | `string` | src/assets/css/theme.css by default. |

**Returns** `{shared: Map<string, string>, light: Map<string, string>, dark: Map<string, string>, defaults: {shared: Map<string, string>, light: Map<string, string>, dark: Map<string, string>}}`

**Throws** `Error`: If the theme name isn't valid or its CSS file is missing.

<sub>`create/create/api/services/helpers.js:736`</sub>

### `checkThemeValues(values, [options])`

Checks unsaved theme property values for WCAG contrast problems in light
and dark mode, filling in missing properties from the Default theme.

| Parameter | Type | Description |
| --- | --- | --- |
| `values` | `object` | `{ shared, light, dark }` property maps or objects. |
| `options` (optional) | `object` |  |
| `options.defaultCss` (optional) | `string` | src/assets/css/theme.css by default. |

**Returns** `string[]`: Contrast warning messages.

<sub>`create/create/api/services/helpers.js:781`</sub>

### `themeSource(name, label, defaultCss, [options])`

The CSS of a theme: either a complete copy of a base theme's colours (when
`values` isn't passed), or only the properties that differ from the Default
theme (when `values` is passed from the editor).

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The theme's name, e.g. `night-ops`. |
| `label` | `string` | Its name to show, e.g. `Night Ops`. |
| `defaultCss` | `string` | The text of the Default theme, assets/css/theme.css. |
| `options` (optional) | `object` |  |
| `options.values` (optional) | `{shared?: Map<string, string>\|object, light?: Map<string, string>\|object, dark?: Map<string, string>\|object}` | Explicit values to write (only differences from Default are emitted). |

**Returns** `string`

<sub>`create/create/api/services/helpers.js:805`</sub>

### `createTheme(name, [options])`

Creates a theme: `assets/themes/NAME.css`, starting from the Default
theme (or another existing theme via `options.base`), added to the list
in themes.js and the imports in themes.css.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | A valid name, e.g. `NightOps` (the theme is `night-ops`). |
| `options` (optional) | `object` |  |
| `options.themesDir` (optional) | `string` | src/assets/themes by default. |
| `options.defaultCss` (optional) | `string` | src/assets/css/theme.css by default. |
| `options.base` (optional) | `string` | Existing theme name to start from (`default` by default). |
| `options.values` (optional) | `{shared?: Map<string, string>\|object, light?: Map<string, string>\|object, dark?: Map<string, string>\|object}` | Explicit token values to write. |

**Returns** `Promise<{name: string, label: string, file: string}>`: The theme's name, label, and CSS file.

**Throws** `Error`: If the name isn't valid, the base theme is missing, or the theme exists.

**Throws** `ThemesFileError`: If themes.js or themes.css can't be changed safely (nothing is written).

<sub>`create/create/api/services/helpers.js:906`</sub>

### `updateTheme(themeName, values, [options])`

Updates an existing user-created theme's CSS file with new property values.
Built-in themes (`default`, `slate`, `forest`, `night-ops`) cannot be
overwritten.

| Parameter | Type | Description |
| --- | --- | --- |
| `themeName` | `string` | Kebab-case theme name (e.g. `ocean-breeze`). |
| `values` | `object` | `{ shared, light, dark }` property maps or objects. |
| `options` (optional) | `object` |  |
| `options.themesDir` (optional) | `string` | src/assets/themes by default. |
| `options.defaultCss` (optional) | `string` | src/assets/css/theme.css by default. |

**Returns** `Promise<{name: string, label: string, file: string}>`

**Throws** `Error`: If the theme is built in, invalid, or doesn't exist.

<sub>`create/create/api/services/helpers.js:998`</sub>

## Inside the module

### `NAME_PATTERN`

Names of apps, components and pages must start with a letter and contain
only letters and digits. This keeps names safe to use as directory names,
custom element names, CSS class names and inside generated JavaScript.

<sub>`create/create/api/services/helpers.js:41`</sub>

### `replaceInFile(file, search, replacement)`

Reads a file, replaces every occurrence of a string, and writes it back.

| Parameter | Type | Description |
| --- | --- | --- |
| `file` | `string` | File to update. |
| `search` | `string` | Text to replace. |
| `replacement` | `string` | Replacement text. |

**Returns** `Promise<void>`

<sub>`create/create/api/services/helpers.js:118`</sub>

### `appsCopying`

Number of apps being copied into src/apps right now.

<sub>`create/create/api/services/helpers.js:124`</sub>

### `filesIn(dir)`

Lists the files in a folder and its subfolders.

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` | The folder. |

**Returns** `string[]`: The files, as paths relative to it with / (no .DS_Store files).

<sub>`create/create/api/services/helpers.js:200`</sub>

### `backupPath(name, backupsDir, now)`

Gives an unused folder for a copy of an app: its name, the date, and the time.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The app's name. |
| `backupsDir` | `string` | The folder it goes in. |
| `now` | `Date` | The time in its name. |

**Returns** `string`: e.g. `backups/Todo-20260102-030405`.

<sub>`create/create/api/services/helpers.js:223`</sub>

### `splitTopLevel(value)`

Splits a CSS value at its own commas, not those inside parentheses.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | e.g. a background with several layers. |

**Returns** `string[]`: The parts, trimmed.

<sub>`create/create/api/services/helpers.js:662`</sub>

### `declarationLines(values, indent)`

Writes declarations as CSS lines, with each layer of a value that has
several gradients (like --m-backdrop) on a line of its own.

| Parameter | Type | Description |
| --- | --- | --- |
| `values` | `Map<string, string>` | Property names and values. |
| `indent` | `string` | The declarations' indent. |

**Returns** `string`

<sub>`create/create/api/services/helpers.js:684`</sub>

### `UNSAFE_CSS_VALUE`

Characters or sequences that must never appear in a theme custom property value.

<sub>`create/create/api/services/helpers.js:696`</sub>

### `UNSAFE_THEME_URL`

URLs in theme values may only point to relative files inside `assets/themes/`.

<sub>`create/create/api/services/helpers.js:699`</sub>

### `filterThemeValues(input, allowed)`

Turns a plain object or Map into a Map of known `--m-*` properties, rejecting
values that contain CSS injection tokens or non-local URLs.

| Parameter | Type | Description |
| --- | --- | --- |
| `input` | `Map<string, string>\|Record<string, string>\|undefined` | Values to normalize. |
| `allowed` | `Set<string>` | Allowed property names. |

**Returns** `Map<string, string>`

**Throws** `Error`: If any property value isn't valid theme CSS.

<sub>`create/create/api/services/helpers.js:710`</sub>
