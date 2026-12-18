# create/create/preview.js

[API reference](Home.md) › Create tool

Hosts an app inside `#app` on the site origin (`PORT`) for
moonsault create's Preview tab, relaying Back, Forward, Reload, and
navigation state back to `CREATE_PORT` via origin-checked `postMessage`.

## Inside the module

### `loadCreateOrigin()`

Loads the allowed moonsault create origin from the server.

**Returns** `Promise<string>`: The create origin URL.

<sub>`create/create/preview.js:13`</sub>

### `safeAppPath(address)`

Validates that an app address stays on this origin under `/apps/`.

| Parameter | Type | Description |
| --- | --- | --- |
| `address` | `string\|null` | Requested app path, e.g. `/apps/Todo/#/about`. |

**Returns** `string`: Safe path, or an empty string if invalid.

<sub>`create/create/preview.js:28`</sub>

### `frameNavigation(frame)`

Returns the inner app frame's Navigation API object when accessible.

| Parameter | Type | Description |
| --- | --- | --- |
| `frame` | `HTMLIFrameElement` | The inner app frame. |

**Returns** `object\|null`

<sub>`create/create/preview.js:49`</sub>

### `frameHash(frame)`

Reads the inner app frame's current URL hash when accessible.

| Parameter | Type | Description |
| --- | --- | --- |
| `frame` | `HTMLIFrameElement` | The inner app frame. |

**Returns** `string`

<sub>`create/create/preview.js:63`</sub>

### `reportState()`

Sends the inner frame's navigation state to moonsault create.

<sub>`create/create/preview.js:80`</sub>
