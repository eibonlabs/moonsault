# create/create/app-frame.js

[API reference](Home.md) › Create tool

Opens apps in frames for moonsault create: the accessibility
test (`accessibility.js`) and the previews beside components and pages
(`previews.js`). Runs in the browser.

An app in one of these frames is really running, but nobody is using it, so
it can't change what's remembered in the browser: a desktop, for example,
would otherwise save its windows squeezed into a small frame over the ones
you left open.

## Exports

### `pause(time)`

Waits.

| Parameter | Type | Description |
| --- | --- | --- |
| `time` | `number` | Milliseconds. |

**Returns** `Promise<void>`

<sub>`create/create/app-frame.js:22`</sub>

### `waitUntil(test, time, [signal])`

Waits until something is so.

| Parameter | Type | Description |
| --- | --- | --- |
| `test` | `function(): *` | Errors count as not yet. |
| `time` | `number` | The longest to wait, in milliseconds. |
| `signal` (optional) | `AbortSignal` | Stops waiting, with its reason as an error. |

**Returns** `Promise<boolean>`: False if it took too long.

<sub>`create/create/app-frame.js:32`</sub>

### `settle(win, [signal], [quiet])`

Waits until a page is finished: it stopped changing for a moment (what it
asked a service for has arrived), its fonts are there, and what moves has
reached its end.

| Parameter | Type | Description |
| --- | --- | --- |
| `win` | `Window` | The frame's window. |
| `signal` (optional) | `AbortSignal` |  |
| `quiet` (optional) | `number` | How long it has to stay the same, in milliseconds. |

**Returns** `Promise<void>`

<sub>`create/create/app-frame.js:59`</sub>

### `shownRoute(frame)`

The route whose page an app is showing.

| Parameter | Type | Description |
| --- | --- | --- |
| `frame` | `HTMLIFrameElement` |  |

**Returns** `string\|null`

<sub>`create/create/app-frame.js:86`</sub>

### `makeFrame(options)`

Makes a frame for an app. It's skipped by the keyboard and by screen readers.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` | `object` |  |
| `options.title` | `string` | The frame's name. |
| `options.width` | `number` | In pixels. |
| `options.height` | `number` | In pixels. |

**Returns** `HTMLIFrameElement`: Not in the page yet.

<sub>`create/create/app-frame.js:97`</sub>

### `openApp(frame, address, [signal])`

Opens an app in a frame that's in the page, and waits until it shows a page.

| Parameter | Type | Description |
| --- | --- | --- |
| `frame` | `HTMLIFrameElement` | From makeFrame. |
| `address` | `string` | The app's address, with a route or without, e.g. `/apps/Todo/#/about`. |
| `signal` (optional) | `AbortSignal` | Stops waiting, with its reason as an error. |

**Returns** `Promise<boolean>`: False if it didn't show a page in time.

<sub>`create/create/app-frame.js:115`</sub>

## Inside the module

### `WAIT`

How long to wait for an app, and for a page to stop changing (milliseconds).

<sub>`create/create/app-frame.js:14`</sub>
