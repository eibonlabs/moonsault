# server/doc-comments.js

[API reference](Home.md) › Server

Reads documentation comments (`/** ... *\/`, written the JSDoc
way) from JavaScript source, without running it and without any packages.

One reader serves three tools:

- `npm run docs` (`build/docs.js`) turns the framework's comments into the
  API reference in `docs/wiki/api/`.
- The development server (`server/api-docs.js`) turns the `@endpoint`
  comments in each app's `api/` folder into the API explorer at `/api/docs/`.
- The checker (`node create check`) reports undocumented functions and
  endpoints, and comments it can't read.

The source is read with a small scanner that knows about strings, template
literals, regular expressions, and comments, so text inside them is never
mistaken for code. Every declaration at the top of a module, in a class
body, or in a named object literal is found, with the comment right above
it (if there is one).

## Exports

### `KNOWN_TAGS`

The tags the reader knows. Any other tag is reported as a problem, so a
typo doesn't quietly disappear from the documentation.

<sub>`server/doc-comments.js:26`</sub>

### `METHODS`

HTTP methods an `@endpoint` can have.

<sub>`server/doc-comments.js:41`</sub>

### `matchBracket(text, open)`

Finds the end of a bracketed piece of source, skipping strings, comments,
and regular expressions inside it.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |
| `open` | `number` | Index of the opening `(`, `[`, or `{`. |

**Returns** `number`: Index of the matching closing bracket, or -1 if there's none.

<sub>`server/doc-comments.js:122`</sub>

### `parameterNames(list)`

Reads a function's parameter names from its parameter list.

| Parameter | Type | Description |
| --- | --- | --- |
| `list` | `string` | The text between the parentheses. |

**Returns** `Array<string\|null>`: One name for each parameter; null for one that is destructured (`{ a, b }` or `[a, b]`).

<sub>`server/doc-comments.js:198`</sub>

### `scan(source)`

Scans JavaScript source: finds its comments and, for each line, what it's
inside of (the top of the module, a class body, an object literal, or
anything else).

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` |  |

**Returns** `{comments: object[], lines: object[]}`: `comments` has `{ text, start, end, doc }` for each block comment (`doc` for `/** *\/` ones); `lines` has `{ start, context }` for each line, where `context` is null at the top of the module, or `{ kind, name }` (`kind` is `class`, `object`, `template` (inside a template literal's `${}`), or `other`).

<sub>`server/doc-comments.js:219`</sub>

### `parseComment(text)`

Splits a doc comment into its description and its tags.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` | The whole comment, from `/**` to `*\/`. |

**Returns** `{description: string, tags: Array<{tag: string, text: string, offset: number}>}`: `offset` is the tag's line within the comment, counted from 0.

<sub>`server/doc-comments.js:405`</sub>

### `readType(text)`

Reads a `{type}` from the start of a tag's text.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |

**Returns** `{type: string, rest: string}`: `type` is '' if there's none.

<sub>`server/doc-comments.js:440`</sub>

### `readName(text)`

Reads a `name`, `[name]`, or `[name=default]` and the description after it,
as in `@param {string} [name='x'] - What it is.`

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` | The tag's text after its type. |

**Returns** `{name: string, optional: boolean, defaultValue: string, description: string}`

<sub>`server/doc-comments.js:458`</sub>

### `readTags(comment, problem)`

Turns a doc comment's tags into a description of the thing it documents.

| Parameter | Type | Description |
| --- | --- | --- |
| `comment` | `{description: string, tags: object[]}` | From parseComment. |
| `problem` | `function(string, number): void` | Called with a message and the comment line it's about, for each tag that can't be read. |

**Returns** `object`: `{ description, params, returns, throws, properties, examples, deprecated, see, typedef, callback, type, module, private, endpoint, path, query, body, responses }`.

<sub>`server/doc-comments.js:489`</sub>

### `exportedNames(source)`

Finds the names a module exports: `export` declarations, `export { ... }`,
and `module.exports = { ... }` (or `= name`, or `module.exports.name =`).

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` |  |

**Returns** `Set<string>`

<sub>`server/doc-comments.js:750`</sub>

### `readSource(source)`

Reads a module's documentation: what it declares (with the comment right
above it, if it has one; a blank line between them separates them), the comments that stand on their own (`@typedef`, `@callback`,
`@endpoint`), and the module's own description.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` | The module's source. |

**Returns** `{module: object\|null, declarations: object[], typedefs: object[], callbacks: object[], endpoints: object[], problems: object[]}`: Each item has the `line` it starts on. `problems` has `{ line, message, severity }`. A declaration's `doc` is null when it has no comment.

**Example**

```js
const { declarations } = readSource(fs.readFileSync('src/lib/router.js', 'utf8'));
declarations.filter((d) => !d.doc).map((d) => d.name); // the undocumented ones
```

<sub>`server/doc-comments.js:793`</sub>

### `needsDoc(declaration)`

Whether a declaration needs a doc comment: functions and classes at the top
of a module; the methods, getters, and setters of classes (a field that
holds a function counts as a method); and the methods, getters, and setters
of an object the module exports (a store, say). Not private ones (`#name`),
constructors, or the callbacks the browser calls on custom elements
(`connectedCallback`, ...). Methods of objects the module keeps to itself
may have one.

| Parameter | Type | Description |
| --- | --- | --- |
| `declaration` | `object` | From readSource. |

**Returns** `boolean`

<sub>`server/doc-comments.js:893`</sub>

### `undocumented(declarations)`

The declarations of a module that need a doc comment and have none. A
getter and setter of the same name share one comment.

| Parameter | Type | Description |
| --- | --- | --- |
| `declarations` | `object[]` | From readSource. |

**Returns** `object[]`

<sub>`server/doc-comments.js:913`</sub>

### `checkDeclaration(declaration)`

Checks a declaration's comment against its code: every `@param` names a
real parameter, and every parameter is documented.

| Parameter | Type | Description |
| --- | --- | --- |
| `declaration` | `object` | From readSource, with its `doc`. |

**Returns** `Array<{line: number, message: string, severity: string}>`

<sub>`server/doc-comments.js:931`</sub>

### `routeParameters(route)`

The names of the path parameters in an endpoint's path (`:id` in
`/api/todos/:id`).

| Parameter | Type | Description |
| --- | --- | --- |
| `route` | `string` |  |

**Returns** `string[]`

<sub>`server/doc-comments.js:964`</sub>

### `checkEndpoint(endpoint)`

Checks an endpoint comment: each `@path` parameter is in the path, it has a
description, and it says what it sends back.

| Parameter | Type | Description |
| --- | --- | --- |
| `endpoint` | `object` | An endpoint doc from readSource. |

**Returns** `Array<{line: number, message: string, severity: string}>`

<sub>`server/doc-comments.js:973`</sub>

## Inside the module

### `ALIASES`

Tags that are other names for another tag.

<sub>`server/doc-comments.js:38`</sub>

### `LIFECYCLE`

Methods custom elements get called by the browser, which need no documentation of their own.

<sub>`server/doc-comments.js:44`</sub>

### `REGEX_AFTER_WORDS`

Words after which a `/` starts a regular expression rather than a division.

<sub>`server/doc-comments.js:49`</sub>

### `REGEX_AFTER_CHARS`

Characters after which a `/` starts a regular expression.

<sub>`server/doc-comments.js:53`</sub>

### `OBJECT_AFTER`

Characters after which `{` starts an object literal rather than a block.

<sub>`server/doc-comments.js:56`</sub>

### `REGEX_AFTER`

Characters after which `/` starts a regular expression in a parameter list or expression.

<sub>`server/doc-comments.js:59`</sub>

### `skipLiteralOrComment(text, index, prevChar)`

Skips a string, comment, or regex literal starting at `index` in `text`.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |
| `index` | `number` |  |
| `prevChar` | `string` | Previous non-whitespace character. |

**Returns** `number`: End index of the token (inclusive), or -1 if none starts here.

<sub>`server/doc-comments.js:69`</sub>

### `splitTopLevel(text)`

Splits a list at its top-level commas (not the ones inside brackets,
strings, comments, or regular expressions).

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` | e.g. the inside of a parameter list. |

**Returns** `string[]`: The trimmed parts, without empty ones.

<sub>`server/doc-comments.js:158`</sub>

### `DECLARATIONS`

Patterns for the declarations the reader recognises, by where they are.
Each one gives the kind, the name, and where the parameter list starts.

<sub>`server/doc-comments.js:601`</sub>

### `STATEMENT_WORDS`

Words that start a statement, so a class-body line starting with one isn't a method.

<sub>`server/doc-comments.js:625`</sub>

### `readParameters(source, open)`

Reads the parameter list that starts at an index.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` |  |
| `open` | `number` | Index of the `(`. |

**Returns** `{names: Array<string\|null>, arrow: boolean, end: number}\|null`: The names, whether `=>` follows the list, and the index after it; null if the list doesn't close.

<sub>`server/doc-comments.js:636`</sub>

### `readDeclaration(source, start, context)`

Recognises a declaration at the start of a line.

| Parameter | Type | Description |
| --- | --- | --- |
| `source` | `string` |  |
| `start` | `number` | Index of the line's first character that isn't a space. |
| `context` | `{kind: string, name: string}\|null` | From scan. |

**Returns** `object\|null`: `{ kind, name, params, exported, isStatic, owner }`, plus `ownerKind` (`class` or `object`) and `accessor` (`get`, `set`, or null) for the members of a class or object; null if the line doesn't start a declaration.

<sub>`server/doc-comments.js:656`</sub>
