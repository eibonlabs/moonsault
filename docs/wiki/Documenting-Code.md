# Documenting Code

Every function, class method, and backend endpoint in moonsault, and in apps built with it, gets a **documentation comment**: a `/** ... */` comment right above it, written the [JSDoc](https://jsdoc.app) way. moonsault reads these comments itself, without any packages:

- **`npm run docs`** turns the framework's comments into the [API reference](api/Home.md) in this wiki.
- **The API explorer** at `/api/docs/` turns the `@endpoint` comments in each app's `api` folder into a page that lists the app's endpoints and lets you try them (see [Backend Services](Backend-Services.md#the-api-explorer)).
- **`node create check`** warns about functions and endpoints that have no comment, and reports comments it can't read.

The comments are for the next person who reads the code, and for AI assistants: they say what something does and how to call it, so nobody has to work it out from the code.

## Functions

Describe what the function does in a sentence or two, then each parameter, then what it returns:

```
/**
 * Shows the note with this id in the editor, or an empty editor for a new note.
 *
 * @param {string} id - The note's id.
 * @param {object} [options]
 * @param {boolean} [options.focus=false] - Moves the keyboard focus to the title.
 * @returns {Promise<boolean>} False if there's no note with this id.
 */
const showNote = async (id, { focus = false } = {}) => {
```

- **Every parameter gets a `@param`**, in order: `@param {type} name - What it is.` An optional parameter is `[name]`, or `[name=default]` with its default.
- **A destructured parameter** (`{ focus }` above) gets a name of its own (`options`), and a `@param` for each part (`options.focus`).
- **`@returns {type} What it is.`** when the function returns something. An `async` function returns a `Promise<...>`.
- **Types** are written in braces: `string`, `number`, `boolean`, `object`, `string[]`, `HTMLElement`, `function`, `Promise<object>`, `string|null`, `*` (anything), or an object's shape, `{x: number, y: number}`.

The same goes for class methods, getters, and setters (a getter and setter of the same name share one comment), and for a class field that holds a function (`render = () => { ... }`, often an event handler), which is a method too. An object the module exports, such as a store, is part of its API, so its methods, getters, and setters need one as well; objects a module keeps to itself (a table of messages, say) may go without. Custom elements' lifecycle callbacks (`connectedCallback`, `disconnectedCallback`, `attributeChangedCallback`, ...) and private methods (`#name`) don't need one, though a comment never hurts.

```
customElements.define(componentName, class extends HTMLElement {
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.refresh();
    }

    /**
     * Loads the todos again and shows them.
     *
     * @returns {Promise<void>}
     */
    async refresh() {
```

## Backend endpoints

Put a comment with an `@endpoint` tag right above each route in a service. Its path is relative to the app (moonsault adds `/apps/APP_NAME`), with `:name` for path parameters, just as in the route:

```
/**
 * Changes a todo's title, whether it's done, or both.
 *
 * @endpoint PUT /api/todos/:id
 * @path {integer} id - The todo's id.
 * @body {string} [title] - The new title (1 to 80 characters).
 * @body {boolean} [done] - Whether it's done.
 * @response 200 {todo} The changed todo.
 * @response 400 {object} The changes aren't valid: { message }.
 * @response 404 {object} No todo has this id: { message }.
 */
app.put(`/apps/${appName}/api/todos/:id`, (request, response) => {
```

| Tag | |
| --- | --- |
| `@endpoint METHOD /api/path` | The method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and the path. |
| `@path {type} name - ...` | A path parameter (`:name` in the path), in `request.params`. |
| `@query {type} [name] - ...` | A URL parameter (`?name=...`), in `request.query`. |
| `@body {type} [name] - ...` | A field of the JSON body, in `request.body`. Without a name, the whole body: `@body {todo} The todo.` |
| `@response status {type} ...` | What it sends back for a status code. Add one for each status it can send. |

The description above the tags says what the endpoint does; its first sentence is the endpoint's summary in the explorer.

### Types for endpoints

Describe the objects your endpoints send and take once, with `@typedef`, and use the name in `@body` and `@response` (`todo`, or `todo[]` for a list):

```
/**
 * A todo.
 *
 * @typedef {object} todo
 * @property {integer} id - Its number, given by the server.
 * @property {string} title - What to do (1 to 80 characters).
 * @property {boolean} done - Whether it's done.
 * @example {"id": 1, "title": "Read the moonsault wiki", "done": false}
 */
```

An `@example` written as JSON fills in the explorer's request body when the endpoint takes the whole type.

## Modules

A comment at the top of a file describes the module: what it's for, and anything that applies to all of it. Start it with `@module` and a name:

```
/**
 * @module server/apps-index
 * @description The page at `/apps/`: a list of the apps the development
 * server is serving, with links to each one.
 */
```

## All the tags

| Tag | |
| --- | --- |
| `@param`, `@returns`, `@throws` | A function's parameters, what it returns, and the errors it throws. |
| `@property` | A property of a `@typedef`, or of an object described by the comment. |
| `@typedef {object} Name`, `@callback Name` | A type, or a kind of function, used in other comments. |
| `@type {type}` | The type of a value. |
| `@example` | Code showing how to use it (everything to the next tag). |
| `@deprecated`, `@see`, `@since` | Notes for readers. |
| `@private` | Leaves it out of the API reference. |
| `@module`, `@description` | A module's name, and its description. |
| `@endpoint`, `@path`, `@query`, `@body`, `@response` | A backend endpoint (above). |

Descriptions and tag texts can use Markdown, such as `code` in backticks. Any other tag is reported as a mistake, so a typo doesn't quietly disappear.

## Checking comments

- **`node create check APP`** (and `npm run check`) warns about each function, method, and route without a comment, and reports comments it can't read: a tag that doesn't exist, a `@param` without a type, a `@param` for a parameter the function doesn't have, a parameter without a `@param`, or an `@endpoint` without a method and path.
- **`npm run docs`** does the same for the framework, and writes the API reference into `docs/wiki/api/`. It doesn't write anything while a comment has an error. `node build/docs.js --check` fails when a comment has a problem or the reference doesn't match the source; the unit tests run it, so run `npm run docs` after changing the framework's comments.
