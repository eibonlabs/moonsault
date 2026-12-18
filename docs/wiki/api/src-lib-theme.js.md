# src/lib/theme.js

[API reference](Home.md) › Framework

The site's theme and its light and dark mode, for every app.
The colours are in CSS: the Default theme in `assets/css/theme.css`, and
the site's other themes in `assets/themes/` (listed in
`assets/themes/themes.js`, with the site's default theme). This module
chooses between them.

- The **theme** is the look: `default`, or another theme's name (`forest`).
  It's shown with `data-theme="NAME"` on `<html>` (none for `default`).
- The **mode** is `system` (follow the operating system, the default),
  `light`, or `dark`, shown with `data-mode` on `<html>` (none for `system`).

Both are remembered in the browser for the whole site, so every app uses
them, and windows that are open (in a desktop, or other tabs) change at
once. moonsault.js loads this module, so every app has it:

    moonsault.setTheme('forest');               // a name from moonsault.themes
    moonsault.setMode('dark');                  // or 'light', 'system'
    moonsault.theme;                            // 'forest'
    moonsault.mode;                             // 'dark'
    moonsault.scheme;                           // 'light' or 'dark': what's shown
    document.addEventListener('moonsault:themechange', (event) => {
        event.detail;                           // { theme, mode, scheme }
    });

`<m-theme-switch>` chooses both: a menu of the themes (when the site has
more than one) and three buttons, Light, Dark, and System, e.g. in a header
or the desktop's taskbar. Its labels can be translated with the
localization keys `themeLabel`, `modeLabel`, `modeLight`, `modeDark`, and
`modeSystem`; a theme's name, with its `label` in themes.js. In a desktop's
window, an app's switch is hidden (`data-m-in-window` on `<html>`), since
the taskbar's switch changes every window.

## Exports

### `THEME_STORAGE_KEY`

Where the chosen theme is kept (localStorage, shared by the site's apps).

<sub>`src/lib/theme.js:40`</sub>

### `MODE_STORAGE_KEY`

Where the chosen mode is kept.

<sub>`src/lib/theme.js:43`</sub>

### `MODES`

The modes.

<sub>`src/lib/theme.js:46`</sub>

### `THEME_NAMES`

The names of the site's themes, in the order of themes.js.

<sub>`src/lib/theme.js:52`</sub>

### `DEFAULT_THEME`

The theme shown until someone chooses one (themes.js; Default if it names no theme in the list).

<sub>`src/lib/theme.js:55`</sub>

### `normalizeMode(value)`

A valid mode: anything else is `system`.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `*` |  |

**Returns** `('system'\|'light'\|'dark')`

<sub>`src/lib/theme.js:63`</sub>

### `normalizeTheme(value)`

A valid theme: one of the site's, or else the site's default theme.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `*` |  |

**Returns** `string`: A theme's name.

<sub>`src/lib/theme.js:71`</sub>

### `reloadThemes()`

Reloads the site's themes from `themes.js` (e.g. after moonsault create adds
a new theme) and updates every `<m-theme-switch>` on the page.

**Returns** `Promise<object[]>`: The updated theme list.

<sub>`src/lib/theme.js:79`</sub>

### `getTheme()`

The chosen theme.

**Returns** `string`: Its name, e.g. `default` or `forest`.

<sub>`src/lib/theme.js:163`</sub>

### `getMode()`

The chosen mode.

**Returns** `('system'\|'light'\|'dark')`

<sub>`src/lib/theme.js:170`</sub>

### `getScheme()`

What's shown: `light` or `dark` (for the `system` mode, the operating system's).

**Returns** `('light'\|'dark')`

<sub>`src/lib/theme.js:177`</sub>

### `getThemes()`

The site's themes, from assets/themes/themes.js, in the order they're
listed (a copy).

**Returns** `Array<{name: string, label: (string\|object)}>`

<sub>`src/lib/theme.js:190`</sub>

### `setTheme(theme)`

Chooses the theme for every app on the site, and remembers it. Fires
`moonsault:themechange` on the document.

| Parameter | Type | Description |
| --- | --- | --- |
| `theme` | `string` | A theme's name, from `moonsault.themes`; any other is the site's default theme. |

**Returns** `string`: The theme that is now used.

<sub>`src/lib/theme.js:226`</sub>

### `setMode(mode)`

Chooses light, dark, or the system's mode for every app on the site, and
remembers it. Fires `moonsault:themechange` on the document.

| Parameter | Type | Description |
| --- | --- | --- |
| `mode` | `('system'\|'light'\|'dark')` |  |

**Returns** `('system'\|'light'\|'dark')`: The mode that is now used.

<sub>`src/lib/theme.js:243`</sub>

## Inside the module

### `availableThemes`

The site's themes (may be refreshed when moonsault create adds a theme).

<sub>`src/lib/theme.js:49`</sub>

### `readStored(key)`

Reads a remembered choice from localStorage.

| Parameter | Type | Description |
| --- | --- | --- |
| `key` | `string` | THEME_STORAGE_KEY or MODE_STORAGE_KEY. |

**Returns** `string\|null`: What's kept, or null if there's nothing (or storage is turned off).

<sub>`src/lib/theme.js:113`</sub>

### `store(key, value)`

Keeps a choice in localStorage, or removes it when it's the default.

| Parameter | Type | Description |
| --- | --- | --- |
| `key` | `string` | THEME_STORAGE_KEY or MODE_STORAGE_KEY. |
| `value` | `string\|null` | What to keep; null removes it. |

<sub>`src/lib/theme.js:127`</sub>

### `readChoices()`

Reads both remembered choices. Before themes had names, the mode was kept
under the theme's key (`moonsault:theme` = `dark`); that's moved to the
mode's key.

**Returns** `{theme: string, mode: ('system'\|'light'\|'dark')}`

<sub>`src/lib/theme.js:146`</sub>

### `apply()`

Shows the current choices on the page, with the `data-theme` and
`data-mode` attributes of the `<html>` element (none for `default` and
`system`).

<sub>`src/lib/theme.js:197`</sub>

### `announce()`

Fires `moonsault:themechange` on the document, with the theme, the mode,
and what's shown (`scheme`: `light` or `dark`).

<sub>`src/lib/theme.js:215`</sub>

### `LABELS`

The switch's texts in English, used when the app's localization.js doesn't have them.

<sub>`src/lib/theme.js:254`</sub>

### `appTexts()`

The app's current language and texts, if the page has an app.

**Returns** `{language: (string\|null), texts: object}`

<sub>`src/lib/theme.js:261`</sub>

### `label(key)`

Gives a text for the theme switch in the app's current language, or in
English if the app's localization.js doesn't have it.

| Parameter | Type | Description |
| --- | --- | --- |
| `key` | `string` | The text's key, e.g. `modeLight`. |

**Returns** `string`: The text.

<sub>`src/lib/theme.js:273`</sub>

### `themeLabel(theme)`

A theme's name to show, in the app's current language when its label has
one for each language.

| Parameter | Type | Description |
| --- | --- | --- |
| `theme` | `{name: string, label: (string\|object)}` | From themes.js. |

**Returns** `string`

<sub>`src/lib/theme.js:282`</sub>

### `ICONS`

Line drawings for the switch (built as elements, so they work under a strict CSP).

<sub>`src/lib/theme.js:292`</sub>

### `icon(name)`

Makes the line drawing for a mode, for the switch.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `('system'\|'light'\|'dark')` | The mode. |

**Returns** `SVGElement`: The drawing (hidden from screen readers).

<sub>`src/lib/theme.js:304`</sub>

### `MoonsaultThemeSwitch`

The theme switch, `<m-theme-switch>`: a menu of the site's themes (hidden
when there's only one) and three buttons for the mode, Light, Dark, and
System. Both choices are for the whole site.

<sub>`src/lib/theme.js:389`</sub>

### `inDesktopWindow()`

Whether this page is shown in a window of a desktop (`<m-window>`) on the
same site.

**Returns** `boolean`

<sub>`src/lib/theme.js:463`</sub>
