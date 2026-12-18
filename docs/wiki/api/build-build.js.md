# build/build.js

[API reference](Home.md) › Build

Builds `public/` from `src/`, for deploying to any web server.
No packages are needed.

moonsault doesn't need a build to run: browsers load `src/` as it is
(`npm run start:nobuild`). The build makes a copy of `src/` that's ready to
deploy:

- **Backend service code is left out.** JavaScript in each app's `api/`
  folder runs on the server, so it isn't copied (data files there, like
  JSON, are). Neither is each app's `data/` folder, where its services
  keep what they save. See `server/service-source.js`.
- **Modules are preloaded.** Each app's `index.html` (and the site's
  `index.html`, for the default app) gets `<link rel="modulepreload">` tags
  for every module the app imports, so the browser fetches them all at
  once instead of discovering them one import at a time.
- **The apps are listed** in `apps/apps.json` (name, title, description,
  icon, address, and whether it opens in one window or many), for
  launchers like the desktop app. The
  development server makes the same list at `/apps/apps.json`.
- **`public/` matches `src/`.** Files removed from `src/` are removed from
  `public/`. Hidden files (names starting with `.`) aren't copied.

The code itself isn't changed: what runs in production is what you wrote.

- `node build/build.js` builds, then keeps `public/` up to date as `src/`
  changes (used by `npm run start`).
- `node build/build.js --once` builds once and exits; the exit code is
  non-zero if the build failed. Use this for deployments and CI.

## Exports

### `addPreloads(html, appEntry, htmlDir, [srcDir])`

Adds modulepreload links for an app's modules to an index.html.

| Parameter | Type | Description |
| --- | --- | --- |
| `html` | `string` | The index.html. |
| `appEntry` | `string` | The app's app.js in src. |
| `htmlDir` | `string` | The folder the index.html is in, in src. |
| `srcDir` (optional) | `string` | The source root (used to filter server-only preloads). |

**Returns** `string`

<sub>`build/build.js:76`</sub>

### `buildSite([options])`

Builds public/ from src/.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` (optional) | `object` |  |
| `options.srcDir` (optional) | `string` | Defaults to src. |
| `options.publicDir` (optional) | `string` | Defaults to public. |

**Returns** `Promise<{copied: number, removed: number}>`: How many files were written and how many were removed.

**Throws** `Error`: If the source folder doesn't exist.

<sub>`build/build.js:153`</sub>

## Inside the module

### `APPS_JSON`

The list of apps for launchers (e.g. the desktop app), written by the build.

<sub>`build/build.js:45`</sub>

### `PRELOAD_COMMENT`

Marks the lines the build adds to index.html files.

<sub>`build/build.js:48`</sub>

### `listFiles(dir)`

Lists the files under a directory, relative to it, with forward slashes.
Hidden files and folders are left out.

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` |  |

**Returns** `string[]`

<sub>`build/build.js:57`</sub>

### `preloadTargets(srcDir)`

The index.html files that get preloads, and the app each one loads.

| Parameter | Type | Description |
| --- | --- | --- |
| `srcDir` | `string` |  |

**Returns** `Map<string, string>`: index.html path (relative) → app.js path (absolute).

<sub>`build/build.js:100`</sub>

### `writeIfChanged(file, contents)`

Writes a file only if its contents changed.

| Parameter | Type | Description |
| --- | --- | --- |
| `file` | `string` |  |
| `contents` | `Buffer\|string` |  |

**Returns** `Promise<boolean>`: True if it was written.

<sub>`build/build.js:129`</sub>

### `COPYING_URL`

URL used to ask the dev server whether moonsault create is copying an app.

<sub>`build/build.js:218`</sub>

### `isCreateCopying()`

Asks the dev server whether moonsault create is still copying an app, so a
half-copied app isn't built. If the server isn't running, nothing is being
copied through the GUI.

**Returns** `Promise<boolean>`

<sub>`build/build.js:227`</sub>

### `watch()`

Builds once, then again whenever something in src/ changes. Waits while
moonsault create is copying an app.

**Returns** `Promise<void>`: Resolves after the first build, once watching has started.

<sub>`build/build.js:242`</sub>
