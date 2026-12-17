# create/create/theme-editor.js

[API reference](Home.md) › Create tool

The live theme editor in moonsault create (`/create`): lets
users inspect any theme in light and dark mode, tweak `--m-*` custom
properties with live preview and contrast checking, save changes to
user-created themes, or save any edited palette as a new theme (built-in
themes cannot be overwritten).

## Exports

### `TOKEN_GROUPS`

Token groups shown in the editor, matching ThemeGallery's categories.

<sub>`create/create/theme-editor.js:11`</sub>

### `toHexColor(value)`

Normalizes a `#rgb` or `#rrggbb` colour to `#rrggbb` for `<input type="color">`.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | CSS colour value. |

**Returns** `string\|null`: Six-digit hex colour, or `null` if not a solid hex colour.

<sub>`create/create/theme-editor.js:68`</sub>

### `createThemeEditor(options)`

Mounts and manages the Theme Editor inside `#theme-editor`.

| Parameter | Type | Description |
| --- | --- | --- |
| `options` | `object` |  |
| `options.container` | `HTMLElement` | The `#theme-editor` section element. |
| `options.askNewTheme` | `Function` | Prompts for `{ name, base }` or a new theme name: `askNewTheme(baseTheme) => Promise<string\|null>`. |
| `options.showResult` | `Function` | Shows a save/create result dialog: `showResult(response, okTitle, errTitle) => Promise<void>`. |
| `options.onThemesChanged` | `Function` | Callback invoked after saving or creating a theme. |
| `options.onClose` | `Function` | Callback invoked when the user closes the editor. |

**Returns** `{open: Function}`: Controller with `open(themeName)`.

<sub>`create/create/theme-editor.js:170`</sub>

## Inside the module

### `el(tag, [className], [text])`

Creates a DOM element with optional class name and text content.

| Parameter | Type | Description |
| --- | --- | --- |
| `tag` | `string` | HTML tag name. |
| `className` (optional) | `string` | CSS class name(s). |
| `text` (optional) | `string` | Text content. |

**Returns** `HTMLElement`

<sub>`create/create/theme-editor.js:86`</sub>

### `buildPreviewCanvas()`

Builds the live Theme Gallery-style preview card inside the editor.

**Returns** `HTMLElement`

<sub>`create/create/theme-editor.js:102`</sub>
