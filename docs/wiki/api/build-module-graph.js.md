# build/module-graph.js

[API reference](Home.md) › Build

Reads the imports of ES modules, without running them. Used by
the build (to preload an app's modules) and by the app checker.

## Exports

### `stripComments(source)`

Replaces comments (and regex literal bodies) with spaces (keeping line breaks),
so rules only look at code and strings. Strings and template literals are kept.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | JavaScript source. |

**Returns** `string`

<sub>`build/module-graph.js:20`</sub>

### `findImports(code)`

Finds the import specifiers in a module: static imports, `export ... from`,
and dynamic `import()` with a string.

| Parameter | Type | Description |
| --- | --- | --- |
| `code` | `string` | Source without comments. |

**Returns** `Array.<{specifier: string, index: number, dynamic: boolean}>`

<sub>`build/module-graph.js:149`</sub>

### `moduleGraph(entry)`

Lists the modules an entry module loads through static imports with
relative paths (`./x.js`, `../../lib/y.js`), in the order they're found,
starting with the entry module itself. Dynamic `import()` is left out,
because those modules may never be needed. Files that don't exist are
skipped.

| Parameter | Type | Description |
| --- | --- | --- |
| `entry` | `string` | Path of the entry module, e.g. src/apps/Todo/app.js. |

**Returns** `string[]`: Absolute paths.

<sub>`build/module-graph.js:178`</sub>

## Inside the module

### `stringSpans(code)`

Finds the start/end indices of string and template literals in code so
pattern searches can ignore import-like text inside strings.

| Parameter | Type | Description |
| --- | --- | --- |
| `code` | `string` |  |

**Returns** `Array.<[number, number]>`

<sub>`build/module-graph.js:112`</sub>
