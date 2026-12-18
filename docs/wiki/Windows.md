# Windows

moonsault has windows built in: any component can be shown in a window that can be moved, resized, minimized, maximized, and closed, with a taskbar to switch between them. They're in `src/lib/windows.js`, which you import where you use them. They work under a strict Content Security Policy and with the keyboard.

To see them working, create an app with the demo (`node create app NAME --demo`) and open its Desktop page. To show the site's apps together, each in its own window, make a [desktop app](Desktop.md).

## The three elements

- `<m-desktop>`: an area that holds windows. It keeps track of which window is in front, places new windows, keeps windows on it when it changes size, and can arrange them. Give it a size in your CSS.
- `<m-window>`: a window. Its children are what's shown in it. Put windows directly inside a desktop.
- `<m-taskbar>`: a button for each window on a desktop. Clicking a button brings its window to the front, or minimizes it if it's already in front. The taskbar also has a button that arranges the windows: its menu has **Cascade**, **Tile Horizontal** (full-width windows stacked from top to bottom), **Tile Vertical** (full-height windows side by side), and **Grid** (rows and columns). Windows tween into place, with a margin around and between them (`--m-window-arrange-gap`, 8 px). Arranging leaves minimized windows alone and restores maximized ones. Tiled and grid windows follow the desktop: when it changes size (the browser window is resized, say), they're laid out again to fill it, until one of them is moved, resized, or closed. Dragging a tiled or grid window gives it back the size it had before it was arranged. Cascade gives the windows a size of its own, so cascaded windows keep it. `data-arrange="false"` on the taskbar leaves the button out.

Their names start with `m-` because they come with moonsault; your own components start with `c-` and pages with `p-`.

## Windows in a page

Import `windows.js` in the page or component's `index.js`, then put the elements in its `html.js`:

```js
// pages/Orders/index.js
import { buildComponent } from '../../../../lib/moonsault.js';
import '../../../../lib/windows.js';
import '../../components/OrderList/index.js';
```

```html
<!-- pages/Orders/html.js -->
<div class="orders-desktop">
    <m-desktop>
        <m-window data-title="Orders" data-x="24" data-y="24" data-width="480" data-height="320">
            <c-order-list></c-order-list>
        </m-window>
    </m-desktop>
    <m-taskbar></m-taskbar>
</div>
```

```css
/* pages/Orders/css.js */
p-orders .orders-desktop {
    display: flex;
    flex-direction: column;
    height: 70vh;
}
p-orders m-desktop {
    flex: 1;
}
```

### Window attributes

| Attribute | What it does |
| --- | --- |
| `data-title` | The title, in the title bar and on the taskbar. |
| `data-icon` | URL of a small image for the title bar and taskbar. |
| `data-x`, `data-y` | Position in pixels, from the desktop's top-left corner. Without them, windows are placed one below and to the right of another. |
| `data-width`, `data-height` | Size in pixels (480 × 320 if not given). |
| `data-min-width`, `data-min-height` | Smallest size (200 × 120 if not given). |
| `data-controls` | Which buttons to show: any of `minimize maximize close` (all by default). `data-controls="close"` shows only the close button. |
| `data-resizable="false"` | A window that can't be resized. |

Windows are always kept on the desktop, a usable size, with enough of the title bar showing to drag them back.

## Opening windows from code

```js
const desktop = this.querySelector('m-desktop');
const list = document.createElement('c-order-list');
const win = desktop.open({ title: 'Orders', content: list, width: 480, height: 320 });
```

`open()` takes `title`, `icon`, `content` (any element), `x`, `y`, `width`, `height`, `controls`, and `resizable`, and returns the new window, which becomes the active one. Use `url` instead of `content` to show a page in an iframe in the window; `sandbox` and `allow` set the iframe's attributes of the same names. Clicking into an iframe brings its window to the front.

The desktop also has:

| | |
| --- | --- |
| `desktop.windows` | The windows, in the order they were opened. |
| `desktop.activeWindow` | The window in front, or `null`. |
| `desktop.cascade()` | Arranges the windows one behind another. |
| `desktop.tileHorizontal()` | **Tile Horizontal:** the windows stacked from top to bottom, each the full width of the desktop. |
| `desktop.tileVertical()` | **Tile Vertical:** the windows side by side from left to right, each the full height of the desktop. |
| `desktop.grid()` | **Grid:** the windows in rows and columns that fill the desktop. |
| `desktop.arrange(name)` | The same, by name: `cascade`, `tile-horizontal`, `tile-vertical`, or `grid`. |
| `desktop.arrangeGap` | The margin in pixels around and between arranged/snapped windows (from `--m-window-arrange-gap`, default `8`). |

Arranged windows have `--m-window-arrange-gap` (8 px) around and between them.

And each window has:

| | |
| --- | --- |
| `win.title` | Get or set the title. |
| `win.content` | The element that holds the window's content. |
| `win.desktop` | The `<m-desktop>` that contains this window, or `null`. |
| `win.geometry` | Get or set `{ x, y, width, height }`. |
| `win.setGeometry(geometry, { animate })` | Move/resize the window, optionally animating the change. |
| `win.state` | `normal`, `minimized`, or `maximized`. |
| `win.active` | True if it's the window in front. |
| `win.activate()`, `win.minimize()`, `win.maximize()`, `win.restore()`, `win.toggleMaximize()` | |
| `win.close()` | Closes the window (see the `m-window-close` event). Returns true if it closed. It leaves `desktop.windows` and the taskbar at once, shrinks a little and fades out, and is then removed from the page. |

## Events

| Event | Fired on | When |
| --- | --- | --- |
| `m-window-close` | the window (bubbles) | Before it closes. Call `event.preventDefault()` to keep it open, for example to ask about unsaved changes. |
| `m-window-focus` | the window (bubbles) | It became the window in front. |
| `m-window-change` | the window (bubbles) | Its title, icon, state, or geometry changed (`event.detail.property`). |
| `m-desktop-change` | the desktop (bubbles) | A window was opened, closed, activated, or changed. |

```js
win.addEventListener('m-window-close', (event) => {
    if (this.#hasUnsavedChanges()) {
        event.preventDefault();
    }
});
```

## Mouse, touch, and keyboard

- Drag the title bar to move a window. Drag it to the left or right edge of the desktop to fill that half (with the same margin, `--m-window-arrange-gap`, as arranged windows), or to the top edge to maximize it (edge to edge). Dragging a snapped window, or a tiled or grid one, gives it back the size it had before, still under the pointer. Resizing it by hand, or `setGeometry()`, makes the new size the one it keeps. A maximized window can't be dragged; its Restore button, or a double-click on its title bar, gives it its size back.
- Drag an edge or corner to resize a window. Double-click the title bar to maximize or restore it.
- The title bar can be focused with Tab: the arrow keys move the window, and Shift with the arrow keys resizes it.
- Clicking in a window, or moving the focus into it, brings it to the front.
- While a window is being moved or resized, iframes in windows don't take the pointer, so dragging over them works.
- Closing a window is animated too: it shrinks a little and fades out.
- Maximizing, minimizing, and restoring are animated: the window's position, size, and opacity change smoothly (see `--m-window-transition-duration` below). Moving and resizing follow the pointer without delay. For people who have asked their system for reduced motion, the changes are immediate.
- A minimized window is hidden with `visibility: hidden`, so it's out of the tab order and hidden from screen readers.
- Minimizing a window that isn't in front leaves the front window as it is: pressing its minimize button doesn't bring it forward first.

## Changing the look

Windows and the taskbar use the site's [theme](Theme.md), so they follow the theme chosen, and light and dark mode, and match the apps in them. Changing the theme's custom properties (such as `--m-accent` or `--m-surface`) changes them too.

The styles use CSS custom properties and plain class names, and are written with `:where()`, so rules in your `app.css` win without needing to be more specific:

```css
m-desktop {
    --m-window-active-titlebar-background: var(--m-surface-raised);
    --m-window-radius: 4px;
    background: var(--m-bg);
}
m-taskbar {
    --m-taskbar-active-background: var(--m-teal-soft);
}
```

To draw a line along the taskbar's edge, use an inset `box-shadow` (`box-shadow: inset 0 1px 0 var(--m-border)`) rather than a `border`: a border takes up a pixel, which can leave the buttons half a pixel off and their text looking off-centre.

Custom properties: `--m-window-transition-duration` (how long maximizing, minimizing, restoring, and closing take; `0.2s`, or `0s` to turn it off; it's `0s` when the system asks for reduced motion), `--m-window-arrange-gap` (the space around and between windows when they're arranged or snapped to a side; `8px`, or `0` for none; set it on `m-desktop`, and read it as `desktop.arrangeGap`), `--m-window-background`, `--m-window-color`, `--m-window-border`, `--m-window-radius`, `--m-window-shadow`, `--m-window-titlebar-background`, `--m-window-titlebar-color`, `--m-window-active-titlebar-background`, `--m-window-active-titlebar-color`, `--m-window-snap-preview`, `--m-taskbar-background`, `--m-taskbar-color`, `--m-taskbar-button-background`, `--m-taskbar-active-background` and `--m-taskbar-active-shadow` (the active window's button, pressed in: from the theme's `--m-selected-background` and `--m-selected-shadow`), and for the arrange menu `--m-taskbar-menu-background`, `--m-taskbar-menu-color`, `--m-taskbar-menu-border`, `--m-taskbar-menu-hover`.

Classes: `m-window-titlebar`, `m-window-icon`, `m-window-title`, `m-window-controls` (with `m-window-minimize`, `m-window-maximize`, `m-window-close`), `m-window-content`, and `m-window-resize`; on the window, `m-window-active`, `m-window-maximized`, `m-window-minimized`, `m-window-fixed` (not resizable), `m-window-closing` (while it fades out), and `m-window-animating` (while it's being maximized, minimized, or restored; it has the `transition`); on the taskbar, `m-taskbar-windows`, `m-taskbar-window`, and `m-taskbar-arrange` (with `m-taskbar-arrange-button`, `m-taskbar-arrange-menu`, and `m-taskbar-arrange-item`).

## Translating the buttons' labels

The buttons have labels for screen readers and tooltips. To translate them, add these keys to `localization.js`: `windowMinimize`, `windowMaximize`, `windowRestore`, `windowClose`, `taskbarWindows` (the taskbar's label), `arrangeWindows` (the arrange button), `arrangeCascade`, `arrangeTileHorizontal`, `arrangeTileVertical`, and `arrangeGrid`. Without them, the labels are in English. They change with `moonsault.setLanguage()`.
