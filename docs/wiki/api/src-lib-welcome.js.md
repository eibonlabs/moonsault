# src/lib/welcome.js

[API reference](Home.md) › Framework

The page shown when the site has no default app yet (a new
copy of moonsault). It says how to make an app, and has buttons that open
moonsault create and that open moonsault create ready to make a desktop app.
Both use moonsault create, which only the development server has; on any
other server the page says how to do it with `node create` instead.

moonsault.js loads this module only when there's no app to show.

## Exports

### `showWelcome(stylesheet)`

Shows the welcome page.

| Parameter | Type | Description |
| --- | --- | --- |
| `stylesheet` | `string` | URL of its CSS (noAppError.css). |

<sub>`src/lib/welcome.js:36`</sub>
