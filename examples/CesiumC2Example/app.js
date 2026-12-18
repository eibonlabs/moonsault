import { setupApp } from '../../lib/moonsault.js';

import { config } from './config.js';

import { localization } from './localization.js';

import { routes, defaultRoute, errorRoute } from './routes.js';

setupApp({
    config: config,
    localization: localization,
    routes: routes,
    defaultRoute: defaultRoute,
    errorRoute: errorRoute,
    // pages are shown in the element with id="page"; the operations page fills it
    layout: `<main id="page"></main>`
});
