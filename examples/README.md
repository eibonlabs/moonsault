# Example Apps

Complete moonsault apps to learn from and try. They aren't in `src/apps`, so a new copy of moonsault starts with no apps and nothing to clean up.

| App | Backend service | What it shows |
| --- | --- | --- |
| `Todo` | Yes | A shared store module, forms, lists, a detail page with URL parameters, a backend service, two-way binding, page transitions, and two languages. It also includes the demo's example components. |
| `Inventory` | Yes | A larger app: a dashboard, a searchable table, forms with validation from the server, stock adjustments with a history, and two languages. Its service saves the inventory in the app's own data folder (`data/inventory.json`), starting from the sample data in `api/seed.json`; stop its service in moonsault create, delete that file, and start it to begin again. |
| `Notes` | Yes | Notes saved as you type, with search and two languages. A backend service keeps each note as a JSON file on the server (in the app's own data folder, `data/notes/`), and refuses to overwrite a note that changed since the editing started. It's made for a [desktop](../docs/wiki/Desktop.md): it opens in a new window each time it's chosen (`moonsault-instances`), each window's title is its note's, and a change in one window shows up in the others at once (`BroadcastChannel`), or within a few seconds from another browser or computer. When two windows change the same note, you choose which version to keep. |
| `EquipmentCheckout` | Yes | Lending out a team's equipment: a list with search as you type and filters kept in the URL, an item page with its photo and checkout history, checking out and in, and a summary of what's available, out, and overdue. It shows how to let people choose a photo (made smaller in the browser, previewed under a strict policy, and saved by the service), dialogs with fields that keep what was typed when the server refuses, and a service that handles two people changing the same item. Its data is in the app's own data folder; stop its service in moonsault create, delete that folder, and start it to begin again with the sample equipment. Built by an AI assistant from this repository's instructions alone, then reviewed. |
| `ThemeGallery` | No | Every part of the site's [theme](../docs/wiki/Theme.md), in whichever theme is chosen, in light and dark mode: live swatches of its colours, gradients, shadows, corners, and spacing (read again on `moonsault:themechange`); headings and text; buttons in every role, with icons, a toolbar, and a button group; every kind of form field, with the browser's validation and the values bound with `bind()`; and alerts, badges, cards, a sortable table, progress bars, details, a dialog, and an empty state. Use it to see how a change to the theme looks everywhere. |
| `CesiumC2Example` | No | A command-and-control view: a [Cesium](../docs/wiki/Using-Third-Party-Libraries.md#example-cesium) globe filling the page, with simulated aircraft, ships, and ground units moving over it, areas of interest, and trails. The panels float over the globe as [windows](../docs/wiki/Windows.md), in two rows on each side that follow the window's size, and you can move, resize, minimize to the taskbar, and arrange: a searchable track list, the selected track's details, layers, and a live event log. A status bar shows counts, the pointer's position, and the time in UTC, switches between the 3D globe and a 2D map, and puts the panels back where they started. Everything uses the theme, see-through over the globe. Cesium is copied into the app (`assets/lib/cesium`, 13 MB). See the note below about its Content Security Policy. |

## Trying One

In moonsault create (`http://localhost:8080/create`), click **Install an App** and choose it. Or in a terminal:

```
node create install Todo
npm run start
```

Either way, its folder is copied into `src/apps/` (see [Installing an Application](../docs/wiki/Installing-an-Application.md)). If it has a backend service, that starts too, without restarting the server.

Open it at `http://localhost:8080/apps/Todo/`, or make it the default app with `node create default Todo`.

To read one without trying it, start with its `app.js`, `routes.js`, and a page in `pages/`.

**CesiumC2Example and a Content Security Policy:** Cesium compiles WebAssembly, so under a strict policy the globe needs `'wasm-unsafe-eval'` (`CSP="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'" npm run start`). Without it, the app says so where the globe would be, and the panels still work. The browser's console also reports three inline styles that Cesium tries to set; they're harmless (see [Using Third-Party Libraries](../docs/wiki/Using-Third-Party-Libraries.md#example-cesium)).

## For moonsault Itself

The unit tests check that these apps follow the rules (`node create check`), and the browser tests use the Todo, Notes, EquipmentCheckout, and ThemeGallery apps (not CesiumC2Example, which needs WebGL and a policy that allows WebAssembly). When the framework changes, update them like any other app.
