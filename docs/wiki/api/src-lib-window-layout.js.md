# src/lib/window-layout.js

[API reference](Home.md) › Framework

Where windows go: keeping them on the desktop, snapping them
to its edges, and arranging them. Pure functions (no DOM), used by
windows.js. Geometry is `{ x, y, width, height }` in pixels, relative to
the desktop's top-left corner.

## Exports

### `MIN_SIZE`

Smallest size of a window.

<sub>`src/lib/window-layout.js:10`</sub>

### `DEFAULT_SIZE`

Size of a new window when none is given.

<sub>`src/lib/window-layout.js:13`</sub>

### `KEEP_VISIBLE`

How much of a window's title bar must stay on the desktop, so it can be dragged back.

<sub>`src/lib/window-layout.js:16`</sub>

### `clampGeometry(geometry, bounds, [min])`

Keeps a window a usable size and on the desktop: at least MIN_SIZE (or the
desktop, if that's smaller), no bigger than the desktop, its title bar
below the top edge, and at least KEEP_VISIBLE pixels of it inside.

| Parameter | Type | Description |
| --- | --- | --- |
| `geometry` | `{x: number, y: number, width: number, height: number}` |  |
| `bounds` | `{width: number, height: number}` | The desktop's size. |
| `min` (optional) | `{width: number, height: number}` | The window's smallest size. |

**Returns** `{x: number, y: number, width: number, height: number}`

<sub>`src/lib/window-layout.js:46`</sub>

### `cascadePosition(index, bounds, [size])`

Where a new window goes: each one a little below and to the right of the
one before, starting again at the top left when they'd go off the desktop.

| Parameter | Type | Description |
| --- | --- | --- |
| `index` | `number` | How many windows are already open. |
| `bounds` | `{width: number, height: number}` | The desktop's size. |
| `size` (optional) | `{width: number, height: number}` | The new window's size. |

**Returns** `{x: number, y: number, width: number, height: number}`

<sub>`src/lib/window-layout.js:66`</sub>

### `cascadeLayout(count, bounds, [options])`

Arranges windows one behind another, each a little below and to the right,
starting `gap` pixels in from the desktop's top left corner.

| Parameter | Type | Description |
| --- | --- | --- |
| `count` | `number` | How many windows. |
| `bounds` | `{width: number, height: number}` | The desktop's size. |
| `options` (optional) | `object` |  |
| `options.gap` (optional) | `number` | Space around the windows, in pixels. Default: `0`. |

**Returns** `Array.<{x: number, y: number, width: number, height: number}>`

<sub>`src/lib/window-layout.js:97`</sub>

### `tileHorizontalLayout(count, bounds, [options])`

Tile Horizontal: windows stacked from top to bottom, each the full width
of the desktop (one row each).

| Parameter | Type | Description |
| --- | --- | --- |
| `count` | `number` | How many windows. |
| `bounds` | `{width: number, height: number}` | The desktop's size. |
| `options` (optional) | `object` |  |
| `options.gap` (optional) | `number` | Space between the windows and around them, in pixels. Default: `0`. |

**Returns** `Array.<{x: number, y: number, width: number, height: number}>`

<sub>`src/lib/window-layout.js:138`</sub>

### `tileVerticalLayout(count, bounds, [options])`

Tile Vertical: windows side by side from left to right, each the full
height of the desktop (one column each).

| Parameter | Type | Description |
| --- | --- | --- |
| `count` | `number` | How many windows. |
| `bounds` | `{width: number, height: number}` | The desktop's size. |
| `options` (optional) | `object` |  |
| `options.gap` (optional) | `number` | Space between the windows and around them, in pixels. Default: `0`. |

**Returns** `Array.<{x: number, y: number, width: number, height: number}>`

<sub>`src/lib/window-layout.js:154`</sub>

### `gridLayout(count, bounds, [options])`

Grid: windows in rows and columns that fill the desktop (as square as
possible). When the last row has fewer windows, they're wider.

| Parameter | Type | Description |
| --- | --- | --- |
| `count` | `number` | How many windows. |
| `bounds` | `{width: number, height: number}` | The desktop's size. |
| `options` (optional) | `object` |  |
| `options.gap` (optional) | `number` | Space between the windows and around them, in pixels. Default: `0`. |

**Returns** `Array.<{x: number, y: number, width: number, height: number}>`

<sub>`src/lib/window-layout.js:170`</sub>

### `snapZone(x, y, bounds)`

Which edge of the desktop the pointer is at, while dragging a window.

| Parameter | Type | Description |
| --- | --- | --- |
| `x` | `number` | Pointer position, relative to the desktop. |
| `y` | `number` | Pointer position, relative to the desktop. |
| `bounds` | `{width: number, height: number}` | The desktop's size. |

**Returns** `('left'\|'right'\|'top'\|null)`: left or right: half of the desktop; top: maximize.

<sub>`src/lib/window-layout.js:190`</sub>

### `snapGeometry(zone, bounds, [options])`

The geometry of a window snapped to an edge of the desktop. A window
snapped to the left or right gets that half of the desktop, with the same
space around it as the arrangements (Tile Vertical with two windows); the
top maximizes it, so it gets the whole desktop.

| Parameter | Type | Description |
| --- | --- | --- |
| `zone` | `('left'\|'right'\|'top')` |  |
| `bounds` | `{width: number, height: number}` | The desktop's size. |
| `options` (optional) | `object` |  |
| `options.gap` (optional) | `number` | Space around the snapped window, in pixels. Default: `0`. |

**Returns** `{x: number, y: number, width: number, height: number}`

<sub>`src/lib/window-layout.js:215`</sub>

### `unsnapGeometry(current, saved, pointerX)`

Where a window goes when it's dragged out of an arrangement or a snap: it
gets back the size it had before (`saved`), and stays under the pointer at
the same place across its title bar (as a share of its width).

| Parameter | Type | Description |
| --- | --- | --- |
| `current` | `{x: number, y: number, width: number, height: number}` | Where the window is now (arranged or snapped). |
| `saved` | `{width: number, height: number}` | The size it had before. |
| `pointerX` | `number` | Where the pointer took hold of it, relative to the desktop. |

**Returns** `{x: number, y: number, width: number, height: number}`

<sub>`src/lib/window-layout.js:235`</sub>

## Inside the module

### `SNAP_DISTANCE`

How close to an edge of the desktop (px) a window must be dragged to snap.

<sub>`src/lib/window-layout.js:19`</sub>

### `CASCADE_STEP`

How far each new window is moved from the one before.

<sub>`src/lib/window-layout.js:22`</sub>

### `toNumber(value, fallback)`

Reads a number, e.g. from a data- attribute.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `*` | The value, e.g. `"120"` or `120`. |
| `fallback` | `number` | Given when the value isn't a number. |

**Returns** `number`: The number, or the fallback.

<sub>`src/lib/window-layout.js:31`</sub>

### `fitGap(gap, length, count)`

The space to leave around arranged windows: `gap`, made smaller if the
desktop is too small for it (each window keeps at least a pixel per part).

| Parameter | Type | Description |
| --- | --- | --- |
| `gap` | `number` |  |
| `length` | `number` | The desktop's width or height. |
| `count` | `number` | How many windows share that length. |

**Returns** `number`

<sub>`src/lib/window-layout.js:85`</sub>

### `split(length, count, [gap])`

Splits a length into `count` whole-pixel parts, with `gap` pixels before,
between, and after them; parts and gaps add up to the length exactly.

| Parameter | Type | Description |
| --- | --- | --- |
| `length` | `number` |  |
| `count` | `number` |  |
| `gap` (optional) | `number` |  Default: `0`. |

**Returns** `Array.<{start: number, size: number}>`

<sub>`src/lib/window-layout.js:119`</sub>
