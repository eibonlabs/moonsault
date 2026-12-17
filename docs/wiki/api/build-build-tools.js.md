# build/build-tools.js

[API reference](Home.md) › Build

Small helpers for the build, such as `debounce` for watch mode.

## Exports

### `debounce(fn, ms)`

Creates a debounced version of the provided function.
The returned wrapper delays invoking `fn` until after `ms` milliseconds have elapsed since the last call.

| Parameter | Type | Description |
| --- | --- | --- |
| `fn` | `Function` | Function to debounce. |
| `ms` | `number` | Delay in milliseconds. |

**Returns** `Function`: Debounced function.

<sub>`build/build-tools.js:14`</sub>
