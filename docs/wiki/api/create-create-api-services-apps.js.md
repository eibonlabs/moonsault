# create/create/api/services/apps.js

[API reference](Home.md) › Create tool

moonsault create's routes for apps: list them, create one, delete one, make one the default, update a desktop app, and start and stop their backend services.

## Exports

### `start(app, options)`

Starts the app service by registering all required routes on the server's
application instance.

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `object` | The server's app (server/http-app.js). |
| `options` | `object` |  |
| `options.services` | `object` | Runs the apps' backend services (server/app-services.js). |
| `options.siteDir` (optional) | `string` | Served site directory (`public/` or `src/`), for readiness checks. |

<sub>`create/create/api/services/apps.js:38`</sub>
