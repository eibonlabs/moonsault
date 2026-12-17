# create/create/api/services/js-data.js

[API reference](Home.md) › Create tool

Reads plain JavaScript data modules (such as `localization.js`
and `themes.js`) without executing any code. Supports `const`/`let`/`var`
declarations, `export` statements, comments, and JSON-like literals (objects,
arrays, strings, untagged template literals without interpolation, numbers,
booleans, `null`, and `undefined`).

## Exports

### `parseJsDataModule(source)`

Parses a JavaScript data module into a map of its declared top-level
bindings without evaluating code.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | The JavaScript source text. |

**Returns** `object`: Top-level declared variable names mapped to their values.

**Throws** `SyntaxError`: If the source contains executable expressions or invalid syntax.

<sub>`create/create/api/services/js-data.js:18`</sub>
