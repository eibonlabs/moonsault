# src/lib/parser.js

[API reference](Home.md) › Framework

Puts components on the page: their HTML (localized) and
their CSS (as constructable stylesheets, added once for each kind of
component, so they work under a strict Content Security Policy), and
loads scripts.

## Exports

### `buildTemplateNodes(template, parentElement)`

Parses a template, localizes it, and appends its top-level elements to the
web component. Only elements are added: top-level text is dropped, and so
are `<link>`, `<style>`, and `<meta>` elements that come before any other
content (the HTML parser puts those in the parsed document's `<head>`).

| Parameter | Type | Description |
| --- | --- | --- |
| `template` | `string` | The HTML to add to the web component. |
| `parentElement` | `HTMLElement` | The component to attach the template to. |

<sub>`src/lib/parser.js:20`</sub>

### `buildStyleNodes(style, componentName)`

Adds a component's CSS to the document, once for each kind of
component. The CSS is added as a constructable stylesheet
(`document.adoptedStyleSheets`), which works under a strict Content
Security Policy (no `'unsafe-inline'` needed). Browsers without
constructable stylesheets get a `<style>` element instead.

Component stylesheets come after the page's own stylesheets, so when a rule
in a component's CSS and one in `app.css` are equally specific, the
component's rule wins.

| Parameter | Type | Description |
| --- | --- | --- |
| `style` | `string` | The component's CSS. |
| `componentName` | `string` | The component name, used to add the CSS only once. |

<sub>`src/lib/parser.js:57`</sub>

### `loadScript(scriptPath, [type])`

Creates a script element with the path to the JS library and adds it to
`<head>`. Does nothing if `<head>` already has a script with that `src`.

| Parameter | Type | Description |
| --- | --- | --- |
| `scriptPath` | `string` | The path of the script to load. |
| `type` (optional) | `string` | The type of script to load (`module`, `text/javascript`, etc.). |

<sub>`src/lib/parser.js:82`</sub>

## Inside the module

### `adoptedStyles`

Names of components whose styles have been added.

<sub>`src/lib/parser.js:31`</sub>

### `supportsAdoptedStyles()`

Whether the browser supports constructable stylesheets (otherwise styles
are added with a `<style>` element).

**Returns** `boolean`: True if the browser supports constructable stylesheets.

<sub>`src/lib/parser.js:39`</sub>
