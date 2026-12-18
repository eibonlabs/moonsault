# moonsault API

This is everything the framework provides. If you need something that isn't
here, write it with web standards inside the app (see recipes.md), not with
another library.

## `src/lib/moonsault.js`

Loaded once by the app's `index.html`. It creates `window.moonsault`, then
loads the app's `app.js`.

### `setupApp(settings)`

Called once, in `app.js`.

| setting | |
| --- | --- |
| `config` | The object from `config.js`. Available as `moonsault.config`. |
| `localization` | The object from `localization.js`. |
| `routes` | From `routes.js`: `{ '#/home': 'p-home', ... }`. Routes start with `#/`; pages start with `p-`. |
| `defaultRoute` | Shown when the URL has no route. Must be one of the routes. |
| `errorRoute` | Shown when the URL's route doesn't exist. Must be one of the routes. |
| `layout` | HTML around the pages. Must contain `<div id="page"></div>`. Components in the layout (like `<c-header>`) are imported in `app.js`. |

`setupApp` throws an error that explains what's wrong if a setting is missing or
invalid.

### `buildComponent(html, css, this)`

Called first in every component's and page's `connectedCallback()`. Adds the
template (translating `data-localize`) and the CSS (once for each kind of
component, in a way that works under a strict Content Security Policy).
Text in the template has to be inside an element: loose text at its top level
is dropped. Returns `true` the first time and `false` if the element was already built
(it was moved in the page, which runs `connectedCallback` again). Use it in
one of two ways:

```js
// 1. Most components: set up once, and skip it all when moved
connectedCallback() {
    if (!buildComponent(html, css, this)) {
        return;
    }
    this.querySelector('button').addEventListener('click', () => this.save());
}
```

```js
// 2. A component whose disconnectedCallback undoes something (listeners on
//    document or window, timers): do that on every connect
connectedCallback() {
    if (buildComponent(html, css, this)) {
        this.#list = this.querySelector('ul'); // once
    }
    document.addEventListener('orders-changed', this.#onOrdersChanged);
    this.refresh();
}

disconnectedCallback() {
    document.removeEventListener('orders-changed', this.#onOrdersChanged);
}
```

A component **without** a `disconnectedCallback` always uses the first form, even
when nothing comes after the check (the checker warns, `build-guard`). Only a
component that has one, and sets nothing up once, may have
`buildComponent(html, css, this);` on its own line.

### `window.moonsault`

| property | |
| --- | --- |
| `moonsault.navigate(route, params)` | Goes to a route, e.g. `moonsault.navigate('#/detail', { id: '42' })`. To change one parameter and keep the rest: `moonsault.navigate(moonsault.currentRoute, { ...moonsault.params, page: '2' })`. `moonsault.navigate(route, params, { replace: true })` changes the current history entry instead of adding one, e.g. for a [search as you type](recipes.md#search-as-you-type). |
| `moonsault.params` | The URL parameters, read-only, e.g. `moonsault.params.id`. Values are strings. |
| `moonsault.currentRoute` / `previousRoute` | e.g. `'#/detail'`. |
| `moonsault.getComponent(selector)` | `document.querySelector`, for finding a component to call its methods. |
| `moonsault.getComponents(selector)` | All matches, as an array. |
| `moonsault.setLanguage(code)` | Changes the language without reloading and fires `moonsault:languagechange` on `document`. |
| `moonsault.language` | The current language. |
| `moonsault.localization` | The app's text, e.g. `moonsault.localization[moonsault.language].saved`. |
| `moonsault.config` | The app's `config.js`. |
| `moonsault.currentApp` | The app's name. |
| `moonsault.currentAppPath` | The app's URL, ending in `/`. Use it for files and services, in templates and `css.js` too: `` `${moonsault.currentAppPath}api/orders` ``. The page may be the site's own `index.html` (for the default app), so a path like `assets/a.png` isn't always in the app. |
| `moonsault.routes`, `defaultRoute`, `errorRoute` | From `setupApp`. |
| `moonsault.setTheme(name)` | The site's theme, by name: one of `moonsault.themes` (`'default'`, `'forest'`, ...). Remembered in the browser for the whole site; every open window changes at once. Fires `moonsault:themechange`. Usually you add `<m-theme-switch>` instead (see [The theme](#the-theme)). |
| `moonsault.setMode(mode)` | Light or dark mode for the whole site: `'light'`, `'dark'`, or `'system'` (follow the operating system, the default). Remembered and shared like the theme. Fires `moonsault:themechange`. |
| `moonsault.theme` | The site's theme's name, e.g. `'default'`. |
| `moonsault.themes` | The site's themes, `[{ name, label }]`, from `src/assets/themes/themes.js` (`label` is a string, or one for each language). |
| `moonsault.mode` | The mode chosen: `'system'`, `'light'`, or `'dark'`. |
| `moonsault.scheme` | What's shown: `'light'` or `'dark'` (for `'system'`, the operating system's). |

### Attributes the framework reads

| attribute | |
| --- | --- |
| `data-localize="key"` | The element's text becomes the text for `key` in the current language (also when the language changes). It replaces **everything** in the element, so put it on one with nothing else inside: `<label><span data-localize="name">Name</span> <input name="name"></label>`. It doesn't set attributes such as `placeholder`; see [Text and languages](recipes.md#text-and-languages). |
| `data-on-hash-change="methodName"` | When only the URL parameters change (same route), the router calls this method on every element that has the attribute. A page can set it on itself in `connectedCallback`. |
| `<body data-app="MyApp">` | In `index.html`: which app to load. |
| `<html lang="en">` | The starting language. |

### Events

| event | |
| --- | --- |
| `moonsault:languagechange` on `document` | After `setLanguage`. `event.detail.language` is the new language. |
| `moonsault:themechange` on `document` | After the theme or the mode changes, here or in another window (or the system's mode, when it's `'system'`). `event.detail` is `{ theme, mode, scheme }`. Read colours again here (`getComputedStyle(document.documentElement).getPropertyValue('--m-accent')`). |

## `src/lib/bind.js`

### `bind(object, property, initialValue, ...targets)`

Makes `object[property]` update its targets whenever it's assigned. A target is:

- an element: its `textContent` is set;
- an `<input>`, `<textarea>`, or `<select>`: its value is set, **and typing
  updates the property** (a checkbox's property is `true` or `false`);
- the radio buttons of a group, all of them: the property is the `value` of the
  chosen one, e.g. `bind(this.#model, 'plan', 'free', ...this.querySelectorAll('input[name="plan"]'))`.
  With the values `true` and `false` and a boolean initial value, it stays a boolean;
- a function: called with `(value, object)`.

Several targets (or an array of them) can be given. `bind()` returns a cleanup
function (`unbind()`) that detaches form-field listeners and releases its
targets (useful when binding to a shared store inside a component with
`disconnectedCallback`). Use a private field as the object:

```js
#model = {};

connectedCallback() {
    if (!buildComponent(html, css, this)) {
        return;
    }
    bind(this.#model, 'name', '', this.querySelector('input[name="name"]'), this.querySelector('.greeting-name'));
    bind(this.#model, 'count', 0, this.querySelector('.count'), (count) => {
        this.querySelector('.empty').hidden = count > 0;
    });
}
```

## `src/lib/windows.js`

Windows for any content. Import it (`import '../../../../lib/windows.js';`)
in the page or component that uses them. Full guide: `docs/wiki/Windows.md`.

```html
<m-desktop>
    <m-window data-title="Orders" data-x="24" data-y="24" data-width="480" data-height="320">
        <c-order-list></c-order-list>
    </m-window>
</m-desktop>
<m-taskbar></m-taskbar>
```

- `<m-desktop>` holds the windows (give it a size in CSS). `desktop.open({ title,
  icon, content, url, x, y, width, height, controls, resizable })` opens a window
  and returns it; `content` is an element, `url` shows a page in an iframe.
  Also `desktop.windows`, `desktop.activeWindow`, `desktop.cascade()`,
  `desktop.tileHorizontal()` (full-width rows), `desktop.tileVertical()`
  (full-height columns), `desktop.grid()` (rows and columns), and
  `desktop.arrange(name)` with `cascade`, `tile-horizontal`, `tile-vertical`, or `grid`.
  Windows tween into place, with `--m-window-arrange-gap` (8px) around and
  between them (and around windows snapped to a side; `desktop.arrangeGap`).
  Tiled and grid windows are laid out again when the desktop changes size,
  until one is moved, resized, or closed; dragging a tiled, grid, or snapped
  window gives it back its earlier size. `win.setGeometry(geometry, { animate })`.
- `<m-window>` attributes: `data-title`, `data-icon`, `data-x`, `data-y`,
  `data-width`, `data-height`, `data-min-width`, `data-min-height`,
  `data-controls` (any of `minimize maximize close`), `data-resizable="false"`.
  Properties and methods: `title`, `content`, `geometry` (`{ x, y, width, height }`),
  `state` (`normal`, `minimized`, `maximized`), `active`, `activate()`,
  `minimize()`, `maximize()`, `restore()`, `toggleMaximize()`, `close()`.
- `<m-taskbar>` shows a button for each window (`data-desktop="selector"` to
  pick a desktop other than the first).
- Events (they bubble): `m-window-close` (cancelable: `preventDefault()` keeps
  the window open), `m-window-focus`, `m-window-change` (`detail.property`),
  and `m-desktop-change` on the desktop.
- Look: CSS custom properties such as `--m-window-active-titlebar-background`,
  `--m-taskbar-background`, `--m-window-arrange-gap` (space around arranged
  windows), and `--m-window-transition-duration` (maximize,
  minimize, restore, and close are tweened; `0s` turns it off), set in `app.css`. Button labels: localization
  keys `windowMinimize`, `windowMaximize`, `windowRestore`, `windowClose`,
  `taskbarWindows`, `arrangeWindows`, `arrangeCascade`, `arrangeTileHorizontal`,
  `arrangeTileVertical`, `arrangeGrid` (English if missing).
- The taskbar has an arrange button (Cascade, Tile Horizontal, Tile Vertical,
  Grid); `<m-taskbar data-arrange="false">` leaves it out.

## `src/lib/messages.js`

Messages between apps shown in a desktop's windows (also between servers).
Full guide: `docs/wiki/Messages-Between-Apps.md`.

```js
import { desktop } from '../../../../lib/messages.js';

await desktop.ready;                                   // true in a desktop, false otherwise
desktop.publish('sensors:selected', { id });           // to every other app that subscribes
const stop = desktop.subscribe('sensors:*', (data, from, topic) => { ... });
const stopAnswering = desktop.handle('sensors:status', async (data, from) => ({ ok: true }));
const status = await desktop.request('sensors:status', { id }, { timeout: 5000 });
desktop.setTitle('Sensor S-12');
desktop.open('NetworkManager');                        // by app name (a new window, unless it's single)
desktop.close();
```

- Topics: letters, numbers, `. : _ - /`; subscriptions may end in `*`.
  `from` is `{ app, title, origin, windowId }`. Data must be copyable by
  `postMessage`; treat it as untrusted input (`textContent`, never `innerHTML`).
- Safe outside a desktop: publishing does nothing, `request` rejects.
- Subscribe in `connectedCallback` (before the `buildComponent` check) and call
  the returned functions in `disconnectedCallback`.
- `desktop:apps` (answered by the desktop app) lists the apps it can open.
- In a desktop, choosing an app opens a new window each time. For an app that
  should have only one window (choosing it again brings it to the front), put
  `<meta name="moonsault-instances" content="single">` in its `index.html`
  (new apps have `content="multiple"`). Windows of the same app share its
  `localStorage`.
- `desktopOrigins: [...]` in `config.js` limits which desktops the app talks to.
- The desktop side is `new MessageHub(desktopElement, { openApp }).start()`
  (already in the desktop app).

## The theme

Every app links `assets/css/framework.css`, which loads the site's theme. Use
it rather than choosing colours, so apps look alike and work in every theme,
in light and dark mode. People choose the theme (Default, Slate, Forest,
Night ops, or the site's own) and the mode in the theme switch, for the whole
site; an app doesn't choose them.

- `src/assets/css/theme.css`: the Default theme, custom properties for
  colours, type, spacing, and shapes, with values for light and dark mode.
  The site's other themes (`src/assets/themes/`) change some of them. All of
  it is in the cascade layer `moonsault-theme`, so any style of the app's own
  wins. Making a theme: the `moonsault-theme` skill.
- `src/assets/css/base.css`: how HTML elements look with them (text, links,
  headings, buttons, form fields, tables, dialogs, code). Every rule is in
  `:where()`, so any rule in `app.css` or a component's `css.js` wins over it.
- `src/lib/theme.js` (loaded by `moonsault.js`): the choice of theme and of
  mode (Light / Dark / System), and `<m-theme-switch>`.

**Don't style buttons, inputs, selects, or links yourself**: they're already
styled. Give a button a class for its role:

| class | |
| --- | --- |
| (none) | An ordinary button. |
| `primary` | The main action. A form's `type="submit"` button is one already. |
| `danger` | Deletes something, or can't be undone. |
| `quiet` | No background, for toolbars and icon buttons. |

**Patterns**, by class:

| class | |
| --- | --- |
| `panel` | A raised area: a form, a table, a card. |
| `alert` | A message, with `info` (the default), `success`, `warning`, or `danger`: `<div class="alert warning" role="status">`. |
| `badge` | A small label, with `accent`, `teal`, `violet`, `success`, `warning`, or `danger`: `<span class="badge success">Active</span>`. |

**Colours and sizes** (use them in your CSS, e.g. `color: var(--m-text-muted)`):

| custom property | |
| --- | --- |
| `--m-bg` | The page's background. |
| `--m-surface`, `--m-surface-raised`, `--m-surface-sunken` | Panels and cards; menus and title bars; inputs and wells. |
| `--m-border`, `--m-border-strong` | Lines and outlines. |
| `--m-hover` | Background of a hovered row or item. |
| `--m-text`, `--m-text-muted`, `--m-text-faint` | Text, secondary text, hints. |
| `--m-accent`, `--m-accent-hover`, `--m-accent-soft`, `--m-on-accent` | The accent (links, the main button, selection); a pale fill of it; text on it. |
| `--m-teal`, `--m-violet` (and `-soft`) | Second colours, e.g. tags and charts. |
| `--m-danger`, `--m-danger-soft`, `--m-on-danger` | Errors, danger fills, and text on `--m-danger`. |
| `--m-success`, `--m-warning` (and `-soft`) | States: success and warnings. |
| `--m-focus`, `--m-selection` | The focus outline, selected text. |
| `--m-selected-background`, `--m-selected-shadow` | Something selected or current, like a list's selected row or the taskbar's active window: a soft fill of the accent (`background`), pressed into its background by a faint outline and an inner shadow (`box-shadow`). |
| `--m-gradient-bar`, `--m-gradient-raised`, `--m-gradient-accent` | Header and toolbar backgrounds; raised buttons; the main button. |
| `--m-backdrop` | The aurora behind the desktop and the welcome screen. |
| `--m-shadow-sm`, `--m-shadow`, `--m-shadow-lg` | Cards; floating panels; menus and windows. |
| `--m-font`, `--m-font-mono` | Fonts. |
| `--m-font-size-sm`, `--m-font-size`, `--m-font-size-lg`, `--m-font-size-xl`, `--m-font-size-2xl` | Text sizes. |
| `--m-space-1` … `--m-space-6` | Spacing: 4, 8, 12, 16, 24, 32 pixels. |
| `--m-radius-sm`, `--m-radius`, `--m-radius-lg` | Corners. |
| `--m-control-height`, `--m-duration`, `--m-ease` | Height of buttons and fields; transitions (0 with reduced motion). |

`examples/ThemeGallery` shows every part of the theme in use, including patterns built from it (a toolbar, a button group, stat cards) in its pages.

**Changing it for one app**: set the custom properties in its `app.css`, e.g.
`:root { --m-accent: #0a8f6a; }`. For one mode only, set them in
`:root[data-mode="dark"]` and in
`@media (prefers-color-scheme: dark) { :root:not([data-mode="light"]) { } }`
(the system's dark mode), the same way `theme.css` does. For one theme only,
add its name: `:root[data-theme="forest"] { }`. These win in every theme, so
don't set colours in an app unless it really needs its own look.

**`<m-theme-switch>`**: a menu of the site's themes (hidden when there's only
one) and three buttons, Light, Dark, and System, e.g. in the app's header. The
choices are for the whole site. In a desktop's window, an app's switch is
hidden (the taskbar has one). Its labels can be translated with the
localization keys `themeLabel`, `modeLabel`, `modeLight`, `modeDark`, and
`modeSystem`.

## `src/lib/localize.js`

`localize(element)` translates the `data-localize` elements inside an element.
`buildComponent` and `setLanguage` already call it; call it yourself only after
adding `data-localize` elements some other way (e.g. creating list items).

## Backend services (`api/services.js`)

Optional. Runs in Node.js inside moonsault's development server
(`server/http-app.js`, no packages), **and only there**: a deployed site is
static files, so its endpoints have to come from the organization's real
backend (keep the paths in `config.js` and the requests in one store module, so
they're easy to point at it). It's never sent to browsers or copied by the
build.

A new app's service starts on the first request to its `api/`. **After changing
a running service, restart it**: in moonsault create (`/create`, choose the app,
then **Restart Service** in its **Services** tab), with
`curl -X PUT http://127.0.0.1:8080/create/api/APP/startService`, or by
restarting the server. Until then it runs its old code, and requests no route
answers get a 503 saying so. One that couldn't start is tried again once its
code changes; the error is in the server's terminal.

```js
const orders = require('./services/orders');

/**
 * Starts the app's backend services: each one registers its routes.
 *
 * @param {object} app - The server's app, for registering routes.
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 * @param {object} options
 * @param {string} options.dataDir - The app's data folder, where its services save.
 */
const start = (app, appName, { dataDir }) => {
    orders.start(app, appName, { dataDir });
};

module.exports = { start };
```

A service that starts something that goes on by itself (`setInterval`,
`fs.watch`, a connection, a queue of files being written) also exports
`stop()`, which ends it (it may be `async`): `module.exports = { start, stop }`.
It's called when the service is stopped or restarted, the app is deleted, or
the server exits; not in a crash, so save data when it changes. Routes don't
need it. Example: `examples/Notes/api/services.js`.

```js
// api/services/orders.js

/**
 * An order.
 *
 * @typedef {object} order
 * @property {integer} id - Its number.
 * @property {string} title - What was ordered.
 * @example {"id": 1, "title": "Paper"}
 */

/**
 * Registers the order routes.
 *
 * @param {object} app - The server's app, for registering routes.
 * @param {string} appName - The app's name.
 */
const start = (app, appName) => {
    /**
     * Lists the orders.
     *
     * @endpoint GET /api/orders
     * @response 200 {order[]} All the orders.
     */
    app.get(`/apps/${appName}/api/orders`, (request, response) => {
        response.json([]);
    });
};

module.exports = { start };
```

The `app` that `start` receives:

| | |
| --- | --- |
| `app.get/post/put/patch/delete(path, handler)` | `:name` in the path is `request.params.name`. A trailing `/` is optional; paths aren't case-sensitive; `get` also answers `HEAD`. |
| `app.use([pathPrefix], handler)` | Runs for every request (under the prefix); call `next()` to continue. |
| `handler(request, response, next)` | Can be `async`. Errors (thrown, rejected, or `next(error)`) send a 500. |
| `request.params`, `request.query`, `request.body` | Path parts, URL parameters, and the parsed JSON body (`{}` if none or `null`; invalid JSON gets a 400, over 1 MB a 413). Only JSON: see [File uploads](#file-uploads). |
| `request.path`, `request.method`, `request.headers` | |
| `response.status(code)` | Chainable: `response.status(404).send({ message: 'Not found' })`. |
| `response.send(body)` / `response.json(body)` | Objects and arrays as JSON; strings as HTML (or the type from `type`); Buffers as binary. |
| `response.sendStatus(code)`, `response.set(name, value)`, `response.type(type)`, `response.redirect([status,] url)` | |

### Keeping data: the app's `data` folder

The server calls `start(app, appName, { dataDir })`. `dataDir` is the app's
own data folder, `src/apps/APP_NAME/data/` (absolute). **Everything the app's
services save goes in it, and nowhere else**: files people create, settings
changed through the app, caches. It doesn't exist until something is saved,
so create it first (`fs.promises.mkdir(dataDir, { recursive: true })`), and
build every path with `path.join(dataDir, ...)`.

- **Why:** the app stays one folder (copying, backing up, or deleting it takes
  its data along), nothing lands among the framework's files or another app's,
  and moonsault keeps it private: the server refuses requests for it (403), the
  build doesn't copy it, git ignores it, and the checker doesn't check it.
- **When:** for whatever a service writes and needs after a restart. Not for
  sample data shipped with the app (keep it in `api/`, read with
  `path.join(__dirname, ...)`), per-browser choices (`localStorage`), or
  secrets (`.env.local`, `process.env`).
- **How:** one file or sub-folder per kind of data (`data/orders.json`,
  `data/notes/`); write to `FILE.tmp`, then rename it over the file; never use
  request data in a file name unless checked against a strict pattern (like
  an id); pass `dataDir` on to the files `services.js` starts.

`node create check` warns (`data-dir`) when service code writes files without
using `dataDir`. Examples: `examples/Notes/api/services/notes.js` (a file per
note in `data/notes/`), `examples/Inventory/api/services/items.js`
(`data/inventory.json`, started from `api/seed.json`).

This is moonsault's own server, not Express: don't `require('express')`
(`node create check` reports it). Use Node.js's own modules (`fs.promises`,
`path`, `crypto`) for everything else. Document every route with an
`@endpoint` comment right above it (see below, and
`examples/Todo/api/services/todos.js`); the API explorer at `/api/docs/` lists
them and lets you try them.

### File uploads

The server only reads JSON bodies. Anything else (`FormData`, a file as the
body) is discarded before the handler runs: `request.body` is `{}`, and there's
nothing left to read from `request`. A small file can be sent inside JSON as
base64, up to about 700 KB, since the whole body is limited to 1 MB:

```js
/**
 * Reads a file as base64.
 *
 * @param {Blob} file - The file.
 * @returns {Promise<string>} Its contents, in base64.
 */
const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
});
// in the service: Buffer.from(request.body.content, 'base64')
```

Photos are nearly always larger, but can be made smaller in the browser first:
see [Photos people choose](recipes.md#photos-people-choose). For other large
files, tell the developer that it needs their real backend.

## Documentation comments

Every function, class method, getter, setter, and backend route has a
`/** ... */` comment right above it (a blank line in between separates them).
That includes class fields that hold a function (`render = () => ...`) and
the methods of an object the module exports, such as a store.
Write one for everything you add, including small helpers. Only custom element
lifecycle callbacks (`connectedCallback`, `disconnectedCallback`,
`attributeChangedCallback`, ...) and `#private` methods may go without.
`node create check` warns about missing ones (`doc-missing`,
`endpoint-missing`) and comments it can't read (`doc-comment`). The full guide
is `docs/wiki/Documenting-Code.md`.

```js
/**
 * Shows the note with this id, or an empty editor for a new note.
 *
 * @param {string} id - The note's id.
 * @param {object} [options]
 * @param {boolean} [options.focus=false] - Moves the keyboard focus to the title.
 * @returns {Promise<boolean>} False if there's no note with this id.
 */
const showNote = async (id, { focus = false } = {}) => { /* ... */ };
```

- A sentence or two on what it does, then `@param {type} name - What it is.`
  for every parameter in order (`[name]` if optional, `[name=default]` with its
  default; a destructured parameter gets a name, like `options`, and a line for
  each part, `options.focus`), then `@returns {type} What it is.` if it
  returns something (`Promise<...>` for `async` functions).
- Types: `string`, `number`, `boolean`, `object`, `string[]`, `HTMLElement`,
  `Event`, `function`, `Promise<object>`, `string|null`, `*`, `{x: number}`.
- A getter and setter of the same name share one comment.
- Other tags: `@throws {Error} When...`, `@example`, `@deprecated`, `@see`,
  `@typedef`/`@property`, `@private`. Unknown tags are reported.

Backend routes: the path is relative to the app, written as in the route.

```js
/**
 * Changes an order's title.
 *
 * @endpoint PUT /api/orders/:id
 * @path {integer} id - The order's id.
 * @query {boolean} [notify] - Sends an email about it.
 * @body {string} title - The new title.
 * @response 200 {order} The changed order.
 * @response 404 {object} No order has this id: { message }.
 */
app.put(`/apps/${appName}/api/orders/:id`, (request, response) => { /* ... */ });
```

| Tag | |
| --- | --- |
| `@endpoint METHOD /api/path` | `GET`, `POST`, `PUT`, `PATCH`, or `DELETE`, and the path with `:name` parts. |
| `@path {type} name - ...` | A `:name` part of the path (`request.params.name`). |
| `@query {type} [name] - ...` | A URL parameter (`request.query.name`). |
| `@body {type} [name] - ...` | A field of the JSON body; without a name, the whole body (`@body {order} The order.`). |
| `@response status {type} ...` | What it sends for that status; one for each status it can send. |

Describe the objects routes take and send once with `@typedef {object} name`
and `@property` lines (an `@example` in JSON fills in the explorer's request
body), and use the name in `@body` and `@response` (`order`, `order[]`).

## The create tool

| command | |
| --- | --- |
| `node create list [APP]` | Apps, or an app's components, pages, and routes. |
| `node create app NAME [--default] [--demo \| --desktop [--update]]` | New app from `create/Template`. `--demo` adds the example pages, components, and services from `create/Demo`; `--desktop` makes a desktop from `create/Desktop` that opens the site's other apps in windows (listed in `apps/apps.json`). `--desktop --update` brings an existing desktop up to date: its code is replaced, its `config.js`, `localization.js`, `index.html`, and `app.css` are kept, and a copy goes to `backups/` first. |
| `node create install [APP [SOURCE]] [--default] [--trust]` | Copies a finished app into `src/apps`, from `examples/` or a folder in `APP_SOURCES`; with no APP, lists them. An app from `APP_SOURCES` needs `--trust`, which is the developer's decision, not yours. (`docs/wiki/Installing-an-Application.md`) |
| `node create page APP NAME` | New page, plus its route in `routes.js`. |
| `node create component APP NAME` | New component. |
| `node create default APP` | Make an app the default one. |
| `node create check [APP]` | Check an app (or all) against the rules. Exit code 1 if there are errors. |
| `node create help` | This list. |

`npm run check` checks every app. The GUI at `http://127.0.0.1:8080/create`
does the same things.
