# create/create/api/services.js

[API reference](Home.md) › Create tool

The API behind moonsault create's page at `/create`: registers the apps, components, pages, themes, check, and install routes on the development server.

## Exports

### `start(app, options)`

Registers moonsault create's API routes on the development server, by
calling `start` on the apps, components, pages, themes, check, and install services.

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `object` | the server's app, for registering routes (see the Backend Services wiki page) |
| `options` | `object` |  |
| `options.services` | `object` | runs the apps' backend services (server/app-services.js) |
| `options.siteDir` (optional) | `string` | the directory served to browsers (`public/` or `src/`) |

<sub>`create/create/api/services.js:22`</sub>
