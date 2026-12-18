# src/lib/welcome.js

[API reference](Home.md) › Framework

The page shown when the site has no default app yet (a new
copy of moonsault). It explains how to create an app (via moonsault create or
`node create` in a terminal), and provides actions to open moonsault create
or jump straight to creating a desktop app.

moonsault.js loads this module only when there's no app to show.

## Exports

### `showWelcome(stylesheet)`

Shows the welcome page.

| Parameter | Type | Description |
| --- | --- | --- |
| `stylesheet` | `string` | URL of its CSS (noAppError.css). |

<sub>`src/lib/welcome.js:35`</sub>
