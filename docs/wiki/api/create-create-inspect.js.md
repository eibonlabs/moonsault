# create/create/inspect.js

[API reference](Home.md) › Create tool

Runs app previews (`previews.js`) and accessibility tests
(`accessibility.js`) on the site origin (`PORT`), reporting results back to
moonsault create on `CREATE_PORT` via origin-checked `postMessage`. Keeping
app execution on `PORT` ensures no app ever runs same-origin with
`/create/api/*`.

## Inside the module

### `active`

Active abort controllers, keyed by request id.

<sub>`create/create/inspect.js:14`</sub>

### `loadCreateOrigin()`

Loads the allowed moonsault create origin from the server.

**Returns** `Promise<string>`: The create origin URL.

<sub>`create/create/inspect.js:21`</sub>

### `handleCommand(data, createOrigin)`

Handles one inspection command sent from moonsault create.

| Parameter | Type | Description |
| --- | --- | --- |
| `data` | `object` | Command payload (`previews`, `accessibility`, or `abort`). |
| `createOrigin` | `string` | Verified origin of moonsault create. |

**Returns** `Promise<void>`

<sub>`create/create/inspect.js:37`</sub>
