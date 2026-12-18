# create/create/previews.js

[API reference](Home.md) › Create tool

The small previews in moonsault create's lists: each theme in
its own colours, and each page and component of the chosen app. Runs in the
browser.

Previews of pages and components are still pictures, made of HTML and CSS.
The app is opened once, out of sight, and goes through its pages; each page,
and each component the first time it's seen, is copied without its code.
Then the app is closed, so however many previews there are, nothing runs.

Previews are only for looking at: the keyboard, the mouse, and screen
readers skip them, and the list has each one's name beside it.

## Exports

### `goThrough(options)`

Goes through an app once, and hands over a picture of each page and component.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` | `object` |  |
| `options.appPath` | `string` | The app's address, e.g. `/apps/Todo/`. |
| `options.components` | `object[]` | `{ name, tag, module }` for each. |
| `options.pages` | `object[]` | `{ name, tag, route, module }` for each. |
| `options.onPicture` | `function(object, (string\|null), string=): void` | Called with each part, its picture (null when there's none), and what to say instead. |
| `options.signal` | `AbortSignal` | Stops it. |

**Returns** `Promise<void>`

**Throws** `Error`: If the app doesn't open, or it's stopped.

<sub>`create/create/previews.js:210`</sub>

### `makePreviews(options)`

Adds a preview to the start of each row of the app's lists. They stay empty
until `start` is called, since making them runs the app.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` | `object` |  |
| `options.appPath` | `string` | The app's address, e.g. `/apps/Todo/`. |
| `options.components` | `{list: HTMLElement, parts: object[]}` | The list, whose children are the rows, and the component of each row: `{ name, tag, route, module }`. |
| `options.pages` | `{list: HTMLElement, parts: object[]}` | The same for pages. |
| `options.siteOrigin` (optional) | `string` | Origin serving the app (PORT) when different from this page. |

**Returns** `{start: function(): void, stop: function(): void}`: `start` makes the previews, the first time it's called; `stop` ends that, for when another app is chosen.

<sub>`create/create/previews.js:411`</sub>

### `showThemeSamples(list, names)`

Adds a sample of its theme, in light and in dark mode, to each row of a list.

| Parameter | Type | Description |
| --- | --- | --- |
| `list` | `HTMLElement` | Its children are the rows. |
| `names` | `string[]` | The theme of each row. |

**Returns** `Promise<void>`

<sub>`create/create/previews.js:555`</sub>

## Inside the module

### `THUMBNAIL_WIDTH`

The width of a preview, as in the page's styles.

<sub>`create/create/previews.js:19`</sub>

### `VIEWS`

How much of an app a preview shows: a whole page, or a component by itself, which is smaller.

<sub>`create/create/previews.js:21`</sub>

### `WAIT`

How long to wait for a new component or page, which the build copies first, and for each page (milliseconds).

<sub>`create/create/previews.js:23`</sub>

### `isVisible(element)`

True if there's anything to see of an element: text, a picture, a control,
or something with a colour or an outline.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |

**Returns** `boolean`

<sub>`create/create/previews.js:34`</sub>

### `copyElement(element)`

Copies an element as it looks now: with what's typed and chosen in its
fields, and what's drawn on its canvases, and without anything that runs.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `Element` |  |

**Returns** `Element`: The copy, not in a page.

<sub>`create/create/previews.js:53`</sub>

### `takePicture(doc, [element])`

Takes a still picture of a page, or of one thing on it: a whole HTML
document with its styles.

| Parameter | Type | Description |
| --- | --- | --- |
| `doc` | `Document` | The app's page. |
| `element` (optional) | `Element` | What to show by itself; the whole page by default. |

**Returns** `string`: HTML.

<sub>`create/create/previews.js:107`</sub>

### `afterDrawing(win, action, [signal])`

Calls a function right after an app has drawn what's on its canvases: a 3D
canvas is empty at any other time.

| Parameter | Type | Description |
| --- | --- | --- |
| `win` | `Window` | The frame's window. |
| `action` | `function(): *` |  |
| `signal` (optional) | `AbortSignal` | Stops waiting if aborted. |

**Returns** `Promise<*>`: What it returned.

<sub>`create/create/previews.js:161`</sub>

### `pictures`

The pictures on the page, which follow the site's theme.

<sub>`create/create/previews.js:292`</sub>

### `matchTheme(frame)`

Shows a picture the way the site is now: in its theme, and light or dark.

| Parameter | Type | Description |
| --- | --- | --- |
| `frame` | `HTMLIFrameElement` |  |

<sub>`create/create/previews.js:299`</sub>

### `goThroughRemote(options)`

Runs `goThrough` inside the site origin's read-only inspector frame so the
app never executes on `CREATE_PORT`.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` | `object` |  |
| `options.siteOrigin` | `string` | Origin serving the app (PORT). |
| `options.appPath` | `string` | App path on `siteOrigin`, e.g. `/apps/Todo/`. |
| `options.components` | `object[]` | Component descriptors. |
| `options.pages` | `object[]` | Page descriptors. |
| `options.onPicture` | `function(object, (string\|null), string=): void` | Picture callback. |
| `options.signal` | `AbortSignal` | Abort signal. |

**Returns** `Promise<void>`

<sub>`create/create/previews.js:326`</sub>

### `readThemes(names)`

Reads the values of every theme in both modes. A theme's rules are for a
whole page, so they're read in a frame that's a page of its own.

| Parameter | Type | Description |
| --- | --- | --- |
| `names` | `string[]` | The themes' names. |

**Returns** `Promise<Map<string, {light: Map<string, string>, dark: Map<string, string>}>>`

<sub>`create/create/previews.js:491`</sub>

### `makeSample(values, mode)`

Makes a sample of a theme in one mode: its page, a panel with text, the
main button, and badges, styled like anything else on the page.

| Parameter | Type | Description |
| --- | --- | --- |
| `values` | `Map<string, string>` | The theme's properties, from readThemes. |
| `mode` | `string` | `light` or `dark`. |

**Returns** `HTMLElement`

<sub>`create/create/previews.js:525`</sub>
