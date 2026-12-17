# build/docs.js

[API reference](Home.md) › Build

Makes moonsault's API reference (`npm run docs`): a Markdown
page for each module of the framework, the server, the build, and the create
tool, written into `docs/wiki/api/` from the modules' documentation comments
and read in the wiki at `/wiki/`. No packages are needed: the comments are
read by `server/doc-comments.js`.

The comments are checked as they're read. Errors (a tag that doesn't exist,
a `@param` for a parameter the function doesn't have) stop the reference
from being written; warnings (a function with no comment, a parameter with
no `@param`) are listed.

- `node build/docs.js` writes the reference, and removes pages for modules
  that are gone.
- `node build/docs.js --check` writes nothing; it fails if the comments
  have errors or warnings, or if the pages in `docs/wiki/api/` don't match
  the source (run `npm run docs` to bring them up to date).

## Exports

### `OUT_DIR`

Where the reference is written, inside the wiki.

<sub>`build/docs.js:27`</sub>

### `GROUPS`

The parts of moonsault the reference covers, in the order they're listed.

<sub>`build/docs.js:30`</sub>

### `pageName(file)`

The name of a module's page: its path, with `-` for `/`.

| Parameter | Type | Description |
| --- | --- | --- |
| `file` | `string` | e.g. `src/lib/router.js`. |

**Returns** `string`: e.g. `src-lib-router.js.md`.

<sub>`build/docs.js:82`</sub>

### `modulePage(file, groupTitle)`

Makes the page for one module.

| Parameter | Type | Description |
| --- | --- | --- |
| `file` | `string` | The module's path, relative to the project. |
| `groupTitle` | `string` | The group it's listed in. |

**Returns** `{page: string, summary: string, problems: object[]}`: The page's Markdown, a one-line summary for the overview, and what's wrong with its comments.

<sub>`build/docs.js:236`</sub>

### `buildReference()`

Makes the whole reference: a page for each module, and the overview
(`Home.md`) that lists them by group.

**Returns** `{pages: Map<string, string>, problems: object[]}`: The pages by file name, and every problem found, each with its `file`.

<sub>`build/docs.js:299`</sub>

## Inside the module

### `groupFiles(group)`

Lists a group's source files, its `first` files leading.

| Parameter | Type | Description |
| --- | --- | --- |
| `group` | `object` | One of GROUPS. |

**Returns** `string[]`: Paths relative to the project, with `/`.

<sub>`build/docs.js:63`</sub>

### `cell(text)`

Makes text safe for a Markdown table cell (one line, no `|`).

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |

**Returns** `string`

<sub>`build/docs.js:90`</sub>

### `typeText(type)`

Shows a type as code, safe for a table cell.

| Parameter | Type | Description |
| --- | --- | --- |
| `type` | `string` |  |

**Returns** `string`

<sub>`build/docs.js:98`</sub>

### `firstSentence(text)`

The first sentence of a description, for lists.

| Parameter | Type | Description |
| --- | --- | --- |
| `text` | `string` |  |

**Returns** `string`

<sub>`build/docs.js:106`</sub>

### `signature(declaration)`

A function's signature, from its documented parameters (or its code's).

| Parameter | Type | Description |
| --- | --- | --- |
| `declaration` | `object` | From readSource. |

**Returns** `string`: e.g. `navigate(route, [params])`.

<sub>`build/docs.js:118`</sub>

### `details(doc)`

The Markdown for a description's details: parameters, what's returned,
errors, examples, and links.

| Parameter | Type | Description |
| --- | --- | --- |
| `doc` | `object` | A doc from readSource. |

**Returns** `string[]`: Lines.

<sub>`build/docs.js:137`</sub>

### `source(file, line)`

Where something is defined, for the end of its entry.

| Parameter | Type | Description |
| --- | --- | --- |
| `file` | `string` |  |
| `line` | `number` |  |

**Returns** `string`

<sub>`build/docs.js:184`</sub>

### `entry(declaration, members, file)`

The Markdown entry for a declaration, with its members (a class's methods,
or a function's returned object).

| Parameter | Type | Description |
| --- | --- | --- |
| `declaration` | `object` | From readSource. |
| `members` | `object[]` | Declarations owned by this one. |
| `file` | `string` | The module's path. |

**Returns** `string[]`: Lines.

<sub>`build/docs.js:195`</sub>

### `printProblems(problems)`

Prints problems as `file:line severity message`.

| Parameter | Type | Description |
| --- | --- | --- |
| `problems` | `object[]` |  |

<sub>`build/docs.js:329`</sub>

### `main(args)`

Runs `npm run docs` (or `--check`).

| Parameter | Type | Description |
| --- | --- | --- |
| `args` | `string[]` | The command line's arguments. |

**Returns** `number`: The exit code.

<sub>`build/docs.js:341`</sub>
