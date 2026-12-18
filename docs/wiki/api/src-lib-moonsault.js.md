# src/lib/moonsault.js

[API reference](Home.md) › Framework

The framework's entry point, which every app loads.
`setupApp(settings)` starts an app with its config, localization, routes,
and layout, and `buildComponent(html, css, this)` builds a component or
page. It also makes the global `moonsault` object, with the app's
settings, the current route and parameters, `navigate`, `setLanguage`,
`getComponent`, `getComponents`, `setTheme`, and `setMode`.

## Exports

### `buildComponent(html, css, component)`

Builds a component: adds its template (translated with
`data-localize`) and its CSS (once for each kind of component). Call it
from `connectedCallback()`:

    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        // one-time setup: event listeners, loading data, ...
    }

The template is only added the first time. `connectedCallback()` also runs
when a component is moved to a different place in the page, and the
template must not be added again then.

| Parameter | Type | Description |
| --- | --- | --- |
| `html` | `string` | The component's HTML (from html.js). |
| `css` | `string` | The component's CSS (from css.js). |
| `component` | `HTMLElement` | The component (`this`). |

**Returns** `boolean`: True the first time the component is built, false when it was already built.

**Throws** `TypeError`: If html or css isn't a string, or component isn't an HTMLElement.

<sub>`src/lib/moonsault.js:145`</sub>

### `setupApp(settings)`

Sets up the application. Called once, from the app's `app.js`.

| Parameter | Type | Description |
| --- | --- | --- |
| `settings` | `object` |  |
| `settings.config` (optional) | `object` | The app's config.js. Default: `{}`. |
| `settings.localization` (optional) | `object` | The app's localization.js. Default: `{}`. |
| `settings.routes` | `object` | The routes from routes.js. |
| `settings.defaultRoute` (optional) | `string` | Route shown when the URL has none. Defaults to the first route that isn't `errorRoute`. |
| `settings.errorRoute` (optional) | `string` | Route shown for unknown routes. Defaults to `#/error`. |
| `settings.layout` | `string` | HTML for the app's layout. Must contain `<div id="page"></div>`. |

**Throws** `TypeError`: If the settings have problems (each one is listed in the message).

<sub>`src/lib/moonsault.js:211`</sub>

## Inside the module

### `setLanguage(languageCode)`

Changes the language and translates everything on the page
that has a `data-localize` attribute, without reloading. Fires a
`moonsault:languagechange` event on the document, so components with other
text can update too. `en-US` uses `en` if there is no `en-US`.

| Parameter | Type | Description |
| --- | --- | --- |
| `languageCode` | `string` | The language to use, e.g. `es`. |

**Returns** `string`: The language that is now used.

<sub>`src/lib/moonsault.js:27`</sub>

### `getComponent(selector)`

Finds a component (or any element) in the page, e.g.
`moonsault.getComponent('c-todo-list')`, so you can call its methods.

| Parameter | Type | Description |
| --- | --- | --- |
| `selector` | `string` | A tag name or any CSS selector. |

**Returns** `HTMLElement\|null`

<sub>`src/lib/moonsault.js:46`</sub>

### `getComponents(selector)`

Finds every matching component in the page, e.g. all
`c-todo-item` components.

| Parameter | Type | Description |
| --- | --- | --- |
| `selector` | `string` | A tag name or any CSS selector. |

**Returns** `HTMLElement[]`

<sub>`src/lib/moonsault.js:55`</sub>

### `createMoonsault()`

The moonsault object (`window.moonsault`): the current app's
settings and the framework's API.

| Property | Type | Description |
| --- | --- | --- |
| `config` | `object` | The app's config.js. |
| `currentApp` | `string` | The app's name. |
| `currentAppPath` | `string` | The URL of the app's directory, ending in `/`. |
| `language` | `string` | The current language code: a key of `localization` when one matches (`en-US` uses `en`), or else the code as given (by the page's `lang` attribute or `setLanguage`). |
| `localization` | `object` | The app's localization.js. |
| `routes` | `object` | The app's routes. |
| `defaultRoute` | `string` | Shown when the URL has no route. |
| `errorRoute` | `string` | Shown when the URL's route doesn't exist. |
| `currentRoute` | `string` | The route being shown, e.g. `#/home`. |
| `previousRoute` | `string` | The route shown before it. |
| `params` | `object` | The current URL parameters (read-only). Change them with `navigate`. |
| `electron` | `boolean` | True when running in Electron. |
| `theme` | `string` | The site's theme, by name (`default`, `forest`, ...). Change it with `setTheme`. |
| `themes` | `Array<{name: string, label: (string\|object)}>` | The site's themes, from `assets/themes/themes.js`. |
| `mode` | `string` | Light or dark mode: `system`, `light`, or `dark`. Change it with `setMode`. |
| `scheme` | `string` | What's shown: `light` or `dark` (for the `system` mode, the operating system's). |
| `navigate` | `function` | Goes to a route with URL parameters: `navigate(route, params, { replace })`. |
| `setLanguage` | `function` | Changes the language: `setLanguage(languageCode)`. |
| `getComponent` | `function` | Finds the first element that matches a selector. |
| `getComponents` | `function` | Finds every element that matches a selector. |
| `setTheme` | `function` | Chooses the site's theme: `setTheme('forest')`, a name from `themes`. |
| `setMode` | `function` | Chooses light or dark mode for the site: `setMode('dark')`, `'light'`, or `'system'`. |

<sub>`src/lib/moonsault.js:85`</sub>

### `builtComponents`

Components whose template has already been built.

<sub>`src/lib/moonsault.js:120`</sub>

### `checkSettings(settings)`

Checks setupApp's settings, so mistakes are explained instead of failing
later in a confusing way.

| Parameter | Type | Description |
| --- | --- | --- |
| `settings` | `object` | setupApp's settings. |

**Throws** `TypeError`: If settings isn't an object, or has problems (each one is listed in the message).

<sub>`src/lib/moonsault.js:165`</sub>

### `setAppStyle()`

Adds the app's `assets/css/app.css`, unless the page already links to it.

<sub>`src/lib/moonsault.js:234`</sub>

### `showAppIdentity()`

Gives the browser tab the app's own title and icon when the app is the
site's default app: the page is then the site's index.html, with the site's
title and icon. They're read from the app's index.html. A title the app has
set itself by then is kept. Does nothing at the app's own address.

**Returns** `Promise<void>`

<sub>`src/lib/moonsault.js:254`</sub>

### `start()`

Starts moonsault: works out which app to load (the body's
data-app attribute), where it is, and its language, then loads its app.js.

<sub>`src/lib/moonsault.js:294`</sub>
