# server/dev.js

[API reference](Home.md) › Server

Runs the build (in watch mode) and the development server
together, for `npm run start`. Their output is labelled `[build]` and
`[server]`. Stopping this (Ctrl+C) stops both; if either one stops, the
other is stopped too.

## Inside the module

### `label(name, stream, target)`

Prefixes each line of a child process's output with its name.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The process name. |
| `stream` | `object` | The child's stdout or stderr. |
| `target` | `object` | process.stdout or process.stderr. |

<sub>`server/dev.js:29`</sub>

### `stop(code)`

Stops both processes and exits.

| Parameter | Type | Description |
| --- | --- | --- |
| `code` | `number` | Exit code. |

<sub>`server/dev.js:64`</sub>
