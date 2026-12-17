# create/create/api/services/check-themes.js

[API reference](Home.md) › Create tool

Checks the site's themes (`src/assets/themes/`) against the
rules on the Making a Theme wiki page, without running them: the list in
`themes.js`, the imports in `themes.css`, and each theme's CSS file. A
theme only sets the Default theme's custom properties (from
`src/assets/css/theme.css`), for light mode and for dark mode, with its two
dark blocks the same; its colours are checked for contrast in both modes,
filled in from the Default theme where it doesn't set them. Used by
`node create check`, `node create theme`, the create GUI, and the tests.

## Exports

### `THEME_NAME`

A theme's name: lower case, words joined by `-` (`night-ops`).

<sub>`create/create/api/services/check-themes.js:18`</sub>

### `CONTRAST_PAIRS`

The colour pairs checked for contrast in each mode: text (or something read
like text) on a background, and the smallest ratio it needs (WCAG 2: 4.5
for text, also hints and placeholders, and 3 for the focus outline). A
background that's a list is a see-through fill on another colour: the soft
colours, which badges, alerts, and the current page's link have behind them. For a gradient, the colour in
its middle is measured, where a button's label is.

<sub>`create/create/api/services/check-themes.js:28`</sub>

### `parseCss(source)`

Reads the rules of a CSS file of custom properties: each rule's selector,
the `@media` it's in, if any, and its declarations. Nested at-rules other
than `@media` and `@layer`, and statements like `@import`, are listed as
`atRules`, for the caller to report.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | The CSS. |

**Returns** `{rules: Array<{selector: string, media: string\|null, declarations: Array<{name: string, value: string, line: number}>, line: number}>, atRules: Array<{text: string, line: number}>}`

<sub>`create/create/api/services/check-themes.js:76`</sub>

### `normalizeSelector(selector)`

A selector without spaces, with double quotes, to compare.

| Parameter | Type | Description |
| --- | --- | --- |
| `selector` | `string` |  |

**Returns** `string`

<sub>`create/create/api/services/check-themes.js:153`</sub>

### `toMap(declarations)`

Turns a list of declarations into a map of name to value (the last wins).

| Parameter | Type | Description |
| --- | --- | --- |
| `declarations` | `Array<{name: string, value: string}>` |  |

**Returns** `Map<string, string>`

<sub>`create/create/api/services/check-themes.js:161`</sub>

### `readDefaultTheme(source)`

Reads the Default theme from `theme.css`: the properties that are the same
in both modes, and those of light and dark mode.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | The CSS of theme.css. |

**Returns** `{shared: Map<string, string>, light: Map<string, string>, dark: Map<string, string>, darkSystem: Map<string, string>}`

<sub>`create/create/api/services/check-themes.js:170`</sub>

### `parseColor(value)`

Reads a colour: `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()`, or `rgba()`.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | A CSS value. |

**Returns** `{r: number, g: number, b: number, a: number}\|null`: Null for anything else (gradients, `color-mix()`, names).

<sub>`create/create/api/services/check-themes.js:189`</sub>

### `readColor(value)`

Reads a colour, or the middle of a gradient.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | A CSS value. |

**Returns** `{r: number, g: number, b: number, a: number}\|null`

<sub>`create/create/api/services/check-themes.js:231`</sub>

## Inside the module

### `blankComments(text)`

Replaces the comments in CSS with spaces, keeping line breaks, so positions
still give the right line.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` | CSS. |

**Returns** `string`

<sub>`create/create/api/services/check-themes.js:65`</sub>

### `gradientMiddle(value)`

The colour in the middle of a gradient: the average of its colour stops.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` | e.g. `linear-gradient(180deg, #1777cc 0%, #0b5eae 100%)`. |

**Returns** `{r: number, g: number, b: number, a: number}\|null`: Null when it has no colour stops that can be read.

<sub>`create/create/api/services/check-themes.js:216`</sub>
