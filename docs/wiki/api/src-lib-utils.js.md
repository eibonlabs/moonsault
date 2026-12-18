# src/lib/utils.js

[API reference](Home.md) › Framework

Small helpers shared by the framework: where an app's folder
is, worked out from the address of the moonsault library.

## Exports

### `getAppPath(libraryUrl, appName)`

Works out the URL of an application's directory from the URL of
the moonsault library. The `apps` directory is always next to the `lib`
directory, so `https://example.com/site/lib/moonsault.js` and the app `TestApp`
give `https://example.com/site/apps/TestApp/`.

| Parameter | Type | Description |
| --- | --- | --- |
| `libraryUrl` | `string` | URL of lib/moonsault.js (`import.meta.url`). |
| `appName` | `string` | Name of the application. |

**Returns** `string`: The application's URL, ending in a forward slash.

**Throws** `TypeError`: If `appName` is not a valid application name.

<sub>`src/lib/utils.js:18`</sub>
