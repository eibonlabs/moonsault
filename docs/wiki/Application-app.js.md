The entry point of the application is `app.js`. This module does a few things:

1. Imports the `setupApp` from the moonsault framework.
2. Imports the application's `config.js` and `localization.js` modules.
3. Imports the routes (and the default and error routes) from the application's `routes.js` module.
4. Imports components that are used outside of the `#page` element.
5. Passes in a template that is used as the overall layout of the application, and is appended to the `body` of the document. This template must include an element with `id="page"`, which is where pages are shown.

```
import { setupApp } from '../../lib/moonsault.js';

import { config } from './config.js';

import { localization } from './localization.js';

import { routes, defaultRoute, errorRoute } from './routes.js';

// components used outside of the #page element
import './components/Header/index.js';
import './components/Footer/index.js';

setupApp({
    config: config,
    localization: localization,
    routes: routes,
    defaultRoute: defaultRoute,
    errorRoute: errorRoute,
    // pages are shown in the element with id="page"
    layout: `
    <c-header></c-header>
    <div id="page"></div>
    <c-footer></c-footer>`
});
```

## `setupApp` Settings

| Setting | Required | Description |
| --- | --- | --- |
| `config` | no | The app's [config.js](Application-config.js.md), available as `moonsault.config` (defaults to `{}`). |
| `localization` | no | The app's [localization.js](Application-localization.js.md) (defaults to `{}`). |
| `routes` | yes | The routes from [routes.js](Application-routes.js.md). |
| `layout` | yes | The HTML for the app's layout. Must contain `<div id="page"></div>`. |
| `defaultRoute` | no | The route to show when the URL doesn't have one, e.g. `#/home`. |
| `errorRoute` | no | The route to show when the URL's route doesn't exist. Defaults to `#/error`. |

## Mistakes Are Explained

`setupApp` checks its settings and throws an error that lists what's wrong: for example, a route that doesn't start with `#/`, a `defaultRoute` that isn't one of the routes, or a layout without `<div id="page"></div>`. `node create check APP` finds the same problems without opening the app.

If `defaultRoute` isn't set, the first route in `routes.js` (other than the error route) is used.
