# create/create/api/services/install.js

[API reference](Home.md) › Create tool

Installs finished apps into `src/apps`: the ones in `examples/`,
and the ones in the folders listed in `APP_SOURCES` (a cloned repository, a
shared drive). Used by `node create install`, the menu, and the page at
`/create`.

A source is a folder of apps, or one app on its own. Nothing is downloaded:
the folders are already on the computer or its network. An app from
`APP_SOURCES` is someone else's code, so looking at it never runs any of it,
and installing it has to be confirmed (`trusted`).

## Exports

### class `InstallError`

Thrown for problems the user can fix; the message is shown as it is.

<sub>`create/create/api/services/install.js:37`</sub>

#### `needsTrust` (property)

True when the only problem is that the app is from outside moonsault, and the user hasn't agreed to install it.

<sub>`create/create/api/services/install.js:39`</sub>

### `appSources([setting], [examplesDir])`

Gives the sources apps can be installed from: `examples/`, then each folder
in `APP_SOURCES` (separated by commas; relative ones start in the moonsault
folder, and `~/` is the home folder). Each is named after its folder, with a
number added when two have the same name.

| Parameter | Type | Description |
| --- | --- | --- |
| `setting` (optional) | `string` | The folders (`APP_SOURCES` by default). |
| `examplesDir` (optional) | `string` | The examples folder (tests use a temporary one). |

**Returns** `AppSource[]`: The sources.

<sub>`create/create/api/services/install.js:59`</sub>

### `readIconUrl(dir, icon)`

Reads an app's icon for showing in the page at `/create`, as a `data:` URL:
the server doesn't serve the files of an app that isn't installed, or isn't built yet.

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` | The app's folder. |
| `icon` | `string` | The icon's path in the app, or ''. |

**Returns** `string`: The URL, or '' when there's no icon to show.

<sub>`create/create/api/services/install.js:122`</sub>

### `listInstallable([options])`

Lists the apps that can be installed.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` (optional) | `object` |  |
| `options.sources` (optional) | `AppSource[]` | Where to look (appSources() by default). |
| `options.appsDir` (optional) | `string` | Where apps are installed (src/apps by default; tests use a temporary folder). |

**Returns** `{sources: object[], apps: object[]}`: `sources` has each source's `name`, `folder`, `outside`, and `problem`; `apps` has each app's `source`, `outside`, `name`, `title`, `description`, `icon` (a `data:` URL or ''), and `installed` (there's already an app with its name).

<sub>`create/create/api/services/install.js:182`</sub>

### `inspectApp(name, [sourceName], [sources])`

Looks at an app before it's installed, without running any of an outside
app's code (the check leaves out its localization.js, which it would have to run).

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The app's name. |
| `sourceName` (optional) | `string` | The source's name. |
| `sources` (optional) | `AppSource[]` | Where to look (appSources() by default). |

**Returns** `Promise<object>`: `{ name, source, outside, files, size, service, csp, check }`: the number of files and their size in bytes, whether it has a backend service, the Content Security Policy it asks for (`moonsault-csp` in its index.html, or ''), and the check's result (as from checkApp).

**Throws** `InstallError`: If there's no such app, or it can't be installed.

<sub>`create/create/api/services/install.js:278`</sub>

### `trustWarning(details)`

What to know before installing an app from outside moonsault.

| Parameter | Type | Description |
| --- | --- | --- |
| `details` | `object` | From inspectApp. |

**Returns** `string`: The warning, or '' for one of moonsault's own examples.

<sub>`create/create/api/services/install.js:301`</sub>

### `installApp(name, [options])`

Installs an app: copies it into src/apps, under its own name. An app that's
already there is never changed. If copying fails, what was copied is removed.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The app's name. |
| `options` (optional) | `object` |  |
| `options.source` (optional) | `string` | The source's name. It can be left out when only one source has the app. |
| `options.trusted` (optional) | `boolean` | The user has agreed to install an app from outside moonsault. Default: `false`. |
| `options.sources` (optional) | `AppSource[]` | Where to look (appSources() by default). |
| `options.appsDir` (optional) | `string` | Where to install it (src/apps by default; tests use a temporary folder). |

**Returns** `Promise<object>`: The app's details, from inspectApp.

**Throws** `InstallError`: If there's no such app, it can't be installed, there's already an app with its name, or it's from outside and not `trusted`.

<sub>`create/create/api/services/install.js:324`</sub>

### `describeInstall(details, [running])`

Says what was installed, and what's left to do.

| Parameter | Type | Description |
| --- | --- | --- |
| `details` | `object` | From installApp. |
| `running` (optional) | `object` | The state of its backend service (from server/app-services.js), when the server installed it. |

**Returns** `string`: The message.

<sub>`create/create/api/services/install.js:389`</sub>

### `start(app, options)`

Registers the routes for installing apps on the development server.

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `object` | The server's app (server/http-app.js). |
| `options` | `object` |  |
| `options.services` | `object` | Runs the apps' backend services (server/app-services.js). |

<sub>`create/create/api/services/install.js:402`</sub>

## Inside the module

### `EXAMPLES_DIR`

The built-in source: moonsault's own example apps.

<sub>`create/create/api/services/install.js:25`</sub>

### `ICON_TYPES`

The icon types shown in the list of apps.

<sub>`create/create/api/services/install.js:28`</sub>

### `MAX_ICON_SIZE`

The largest icon sent with the list of apps (bytes).

<sub>`create/create/api/services/install.js:34`</sub>

### `isRegularFile(file)`

Whether a path is a regular file (not a symbolic link, directory, or device).

| Parameter | Type | Description |
| --- | --- | --- |
| `file` | `string` | The file path. |

**Returns** `boolean`

<sub>`create/create/api/services/install.js:82`</sub>

### `readIndexHtml(dir)`

Reads an app's index.html safely (regular non-symlink file, up to 1 MB).

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` | The app's folder. |

**Returns** `string`: The HTML contents, or '' if unreadable/unsafe.

<sub>`create/create/api/services/install.js:97`</sub>

### `isAppFolder(dir)`

Whether a folder is an app: it has an `index.html` and an `app.js` (regular files).

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` | The folder. |

**Returns** `boolean`: True for an app.

<sub>`create/create/api/services/install.js:112`</sub>

### `findApps(source)`

Finds the apps in a source: each folder in it that's an app, or the source
itself when it's one app on its own (named by `data-app` in its index.html,
since a repository's folder often has another name).

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `AppSource` | The source. |

**Returns** `{apps: Array<{name: string, dir: string}>, problem: string}`: The apps, and what's wrong with the source or some of its folders ('' when nothing is).

<sub>`create/create/api/services/install.js:149`</sub>

### `filesToInstall(dir)`

Lists the files to install from an app's folder. What its services saved
(`data/`), hidden files and folders (such as `.git`), and `node_modules`
are left out.

| Parameter | Type | Description |
| --- | --- | --- |
| `dir` | `string` | The app's folder. |

**Returns** `string[]`: The files, relative to the folder, with forward slashes.

**Throws** `InstallError`: If there's a link (it could lead out of the app, to any file on the computer) or another special file.

<sub>`create/create/api/services/install.js:217`</sub>

### `findApp(name, [sourceName], [sources])`

Finds an app in a source.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The app's name. |
| `sourceName` (optional) | `string` | The source's name. It can be left out when only one source has the app. |
| `sources` (optional) | `AppSource[]` | Where to look (appSources() by default). |

**Returns** `{name: string, dir: string, source: AppSource}`: The app.

**Throws** `InstallError`: If there's no such source or app, or more than one source has it.

<sub>`create/create/api/services/install.js:247`</sub>

### `describeService([running])`

Says what an app's backend service does after installing the app.

| Parameter | Type | Description |
| --- | --- | --- |
| `running` (optional) | `object` | Its state, when the server installed it. |

**Returns** `string`: The message.

<sub>`create/create/api/services/install.js:373`</sub>

## Types

### `AppSource` (`object`)

| Property | Type | Description |
| --- | --- | --- |
| `name` | `string` | What it's called in the tools, e.g. `examples` or `team-apps`. |
| `folder` | `string` | Its full path. |
| `outside` | `boolean` | True for a folder from `APP_SOURCES`; false for moonsault's own examples. |

<sub>`create/create/api/services/install.js:42`</sub>
