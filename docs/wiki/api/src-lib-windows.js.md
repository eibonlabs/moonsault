# src/lib/windows.js

[API reference](Home.md) › Framework

Windows for moonsault apps: `<m-desktop>`, an area that holds
windows and keeps track of them; `<m-window>`, which puts any content in a
window that can be moved, resized, minimized, maximized, and closed; and
`<m-taskbar>`, which shows a desktop's windows. Import it where you use
them:

    import '../../../../lib/windows.js';

    <m-desktop>
        <m-window data-title="Orders" data-width="480" data-height="320">
            <c-order-list></c-order-list>
        </m-window>
    </m-desktop>
    <m-taskbar></m-taskbar>

Open windows from code with `desktop.open({ title, content })`.

The look comes from CSS custom properties (`--m-window-...`,
`--m-taskbar-...`) and classes that apps can restyle in their `app.css`.
The labels of the buttons can be translated with the localization keys
`windowMinimize`, `windowMaximize`, `windowRestore`, `windowClose`,
`taskbarWindows`, `arrangeWindows`, `arrangeCascade`,
`arrangeTileHorizontal`, `arrangeTileVertical`, and `arrangeGrid`.

## Exports

### class `MoonsaultWindow`

A window. Its children become the window's content.

Attributes: `data-title`, `data-icon` (an image URL), `data-x`, `data-y`,
`data-width`, `data-height` (pixels, relative to the desktop),
`data-min-width`, `data-min-height` (its smallest size in pixels; 200 by
120 by default), `data-controls` (which buttons to show: any of
`minimize maximize close`; all by default), and `data-resizable="false"`.

Events (they bubble): `m-window-close` before the window closes (call
`preventDefault()` to keep it open), `m-window-focus` when it becomes the
active window, and `m-window-change` when its title, icon, state, or
geometry changes (`detail.property`).

<sub>`src/lib/windows.js:529`</sub>

#### `desktop` (getter)

The desktop the window is on.

<sub>`src/lib/windows.js:576`</sub>

#### `content` (getter)

The element that holds the window's content: add content to it.

<sub>`src/lib/windows.js:581`</sub>

#### `title` (getter)

The window's title (`data-title`).

<sub>`src/lib/windows.js:586`</sub>

#### `state` (getter)

`normal`, `minimized`, or `maximized`.

<sub>`src/lib/windows.js:595`</sub>

#### `active` (getter)

True if this is the desktop's active (front) window.

<sub>`src/lib/windows.js:600`</sub>

#### `geometry` (getter)

Where the window is and its size, relative to the desktop:
`{ x, y, width, height }`. Setting it moves and resizes the window
(kept on the desktop). While maximized, it's the size the window gets
back when it's restored.

<sub>`src/lib/windows.js:610`</sub>

#### `setGeometry(geometry, [options])`

Moves and resizes the window (kept on the desktop). Leave out what
shouldn't change.

| Parameter | Type | Description |
| --- | --- | --- |
| `geometry` | `object` |  |
| `geometry.x` (optional) | `number` |  |
| `geometry.y` (optional) | `number` |  |
| `geometry.width` (optional) | `number` |  |
| `geometry.height` (optional) | `number` |  |
| `options` (optional) | `object` |  |
| `options.animate` (optional) | `boolean` | Tween to the new place, like maximizing does. Default: `false`. |
| `options.arranged` (optional) | `boolean` | Placed by a tile or grid arrangement (used by the desktop): the window keeps the size it had before, and gets it back when it's dragged. Otherwise the new size is the one it keeps. Default: `false`. |

<sub>`src/lib/windows.js:632`</sub>

#### `activate()`

Brings the window to the front and makes it the active window. A minimized window is restored.

<sub>`src/lib/windows.js:652`</sub>

#### `minimize()`

Hides the window; the taskbar (or `restore()`) shows it again. Does
nothing if `data-controls` leaves out the minimize button.

<sub>`src/lib/windows.js:667`</sub>

#### `maximize()`

Makes the window fill the desktop. Does nothing if `data-controls`
leaves out the maximize button.

<sub>`src/lib/windows.js:681`</sub>

#### `restore()`

Shows a minimized window again, or gives a maximized one its size back.

<sub>`src/lib/windows.js:691`</sub>

#### `toggleMaximize()`

Maximizes the window, or restores it if it's maximized.

<sub>`src/lib/windows.js:703`</sub>

#### `close()`

Closes the window, unless a listener for `m-window-close` calls
`preventDefault()`. It leaves the desktop's list (and the taskbar) at
once, shrinks a little and fades out (`--m-window-transition-duration`;
at once with `0s` or reduced motion, or when it's minimized), and then
it's removed from the page.

**Returns** `boolean`: True if the window was closed.

<sub>`src/lib/windows.js:720`</sub>

#### `placeIfNeeded(index)`

Places a window that hasn't been given a position (used by the desktop),
and keeps it inside the desktop.

| Parameter | Type | Description |
| --- | --- | --- |
| `index` | `number` | How many windows are already open (for the cascade). |

<sub>`src/lib/windows.js:820`</sub>

#### `fitToDesktop()`

Keeps the window on the desktop after the desktop changes size (used by the desktop).

<sub>`src/lib/windows.js:831`</sub>

### class `MoonsaultDesktop`

An area that holds windows (`<m-window>` children). It keeps track of
which window is in front, places new windows, keeps windows on it when it
changes size, and can arrange them. Give it a size in the app's CSS.

Fires `m-desktop-change` whenever a window is opened, closed, activated,
or changed, for taskbars and anything else that lists windows.

<sub>`src/lib/windows.js:1133`</sub>

#### `windows` (getter)

The windows on the desktop, in the order they were opened.

<sub>`src/lib/windows.js:1224`</sub>

#### `arrangeGap` (getter)

The space around and between arranged and snapped windows, in pixels:
the desktop's `--m-window-arrange-gap`, read as a number (its unit is
ignored, so give it in px), or 0 if it isn't a number.

<sub>`src/lib/windows.js:1233`</sub>

#### `activeWindow` (getter)

The active (front) window, or null.

<sub>`src/lib/windows.js:1239`</sub>

#### `open([options])`

Opens a window.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` (optional) | `object` |  |
| `options.title` (optional) | `string` |  Default: `''`. |
| `options.icon` (optional) | `string` | URL of an image for the title bar and taskbar. |
| `options.content` (optional) | `Node` | What to show in the window, e.g. `document.createElement('c-order-list')`. |
| `options.url` (optional) | `string` | A page to show in the window, in an iframe (instead of `content`). |
| `options.sandbox` (optional) | `string` | For `url`: the iframe's `sandbox` attribute, e.g. `'allow-scripts allow-forms'`. |
| `options.allow` (optional) | `string` | For `url`: the iframe's `allow` attribute (permissions such as `fullscreen`). |
| `options.x` (optional) | `number` |  |
| `options.y` (optional) | `number` |  |
| `options.width` (optional) | `number` |  |
| `options.height` (optional) | `number` |  |
| `options.controls` (optional) | `string` | Which buttons to show, e.g. `'minimize close'`. |
| `options.resizable` (optional) | `boolean` | False for a window that can't be resized. |

**Returns** `MoonsaultWindow`: The new window.

**Throws** `TypeError`: If `url` uses a disallowed protocol.

<sub>`src/lib/windows.js:1262`</sub>

#### `windowClosing(win)`

Takes a window out of the desktop's list (and the taskbar) while it
fades out, and makes the next window active. Called by the window when
it starts closing; it's removed from the page afterwards.

| Parameter | Type | Description |
| --- | --- | --- |
| `win` | `MoonsaultWindow` | The window. |

<sub>`src/lib/windows.js:1306`</sub>

#### `windowConnected(win)`

Adds a window to the desktop's list. Called by the window when it's added to the desktop.

| Parameter | Type | Description |
| --- | --- | --- |
| `win` | `MoonsaultWindow` | The window. |

<sub>`src/lib/windows.js:1315`</sub>

#### `bringToFront(win)`

Brings a window to the front and makes it the active window.

| Parameter | Type | Description |
| --- | --- | --- |
| `win` | `MoonsaultWindow` | The window. |

<sub>`src/lib/windows.js:1331`</sub>

#### `activateTop([except])`

Activates the front window that isn't minimized (other than `except`), if there is one.

| Parameter | Type | Description |
| --- | --- | --- |
| `except` (optional) | `MoonsaultWindow` | A window to pass over, e.g. one being minimized. |

<sub>`src/lib/windows.js:1349`</sub>

#### `cascade()`

Arranges the windows that aren't minimized one behind another (maximized ones are restored first).

<sub>`src/lib/windows.js:1360`</sub>

#### `tileHorizontal()`

Tile Horizontal: the windows that aren't minimized stacked from top to
bottom, each the full width of the desktop (maximized ones are restored first).

<sub>`src/lib/windows.js:1368`</sub>

#### `tileVertical()`

Tile Vertical: the windows that aren't minimized side by side, each the
full height of the desktop (maximized ones are restored first).

<sub>`src/lib/windows.js:1376`</sub>

#### `grid()`

Grid: the windows that aren't minimized in rows and columns that fill
the desktop (maximized ones are restored first).

<sub>`src/lib/windows.js:1384`</sub>

#### `arrange(name)`

Arranges the open (not minimized) windows. Used by the taskbar's menu.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `('cascade'\|'tile-horizontal'\|'tile-vertical'\|'grid')` | The arrangement. |

**Throws** `TypeError`: If name isn't one of the arrangements.

<sub>`src/lib/windows.js:1394`</sub>

#### `showSnapPreview(geometry)`

Shows where a dragged window will snap, or hides it. Used by windows.

| Parameter | Type | Description |
| --- | --- | --- |
| `geometry` | `?{x: number, y: number, width: number, height: number}` | Where it will snap, or `null` to hide it. |

<sub>`src/lib/windows.js:1408`</sub>

### class `MoonsaultTaskbar`

A taskbar: a button for each window on a desktop. Clicking a button brings
its window to the front, or minimizes it if it's already in front. The
taskbar's own children (a menu button, a clock, ...) come first, then a
button whose menu arranges the windows (Cascade, Tile Horizontal, Tile
Vertical, and Grid), and then the window buttons. An app's CSS can change
the order with `order` (the arrange button is `.m-taskbar-arrange`, the
window buttons are in `.m-taskbar-windows`).

`data-desktop`: a CSS selector for the desktop (by default, the first
`<m-desktop>` in the page). `data-arrange="false"`: no arrange button.

<sub>`src/lib/windows.js:1516`</sub>

#### `desktop` (getter)

The desktop whose windows are shown.

<sub>`src/lib/windows.js:1549`</sub>

## Inside the module

### `LABELS`

Labels used when the app's localization.js doesn't have them.

<sub>`src/lib/windows.js:43`</sub>

### `ARRANGEMENTS`

The ways to arrange windows: name, desktop method, and label key.

<sub>`src/lib/windows.js:57`</sub>

### `label(key)`

Gives a text for the windows and taskbar in the app's current language, or
in English if the app's localization.js doesn't have it.

| Parameter | Type | Description |
| --- | --- | --- |
| `key` | `string` | The text's key, e.g. `arrangeGrid`. |

**Returns** `string`: The text.

<sub>`src/lib/windows.js:71`</sub>

### `DRAG_DISTANCE`

How far the pointer must move with the button down before a title bar drag starts (px).

<sub>`src/lib/windows.js:78`</sub>

### `KEY_STEP`

How far the arrow keys move or resize a window (px).

<sub>`src/lib/windows.js:81`</sub>

### `CONTROLS`

Buttons a window can have, in the order they're shown.

<sub>`src/lib/windows.js:84`</sub>

### `addStyles()`

Adds the styles of the windows and the taskbar to the page (only once).

<sub>`src/lib/windows.js:457`</sub>

### `element(tag, [className], [attributes])`

Makes an element.

| Parameter | Type | Description |
| --- | --- | --- |
| `tag` | `string` | The tag name. |
| `className` (optional) | `string` | Its class names. |
| `attributes` (optional) | `object` | Attributes to set: name and value. Default: `{}`. |

**Returns** `HTMLElement`: The element.

<sub>`src/lib/windows.js:467`</sub>

### `icon(rects)`

A small line drawing: rectangles in a 18 × 18 box, drawn with the text
colour. Built as elements, so it works under a strict CSP.

| Parameter | Type | Description |
| --- | --- | --- |
| `rects` | `Array.<Array.<number>>` | [x, y, width, height] for each rectangle. |

**Returns** `SVGElement`

<sub>`src/lib/windows.js:485`</sub>

### `ICONS`

Pictures of each arrangement (and of the arrange button).

<sub>`src/lib/windows.js:505`</sub>
