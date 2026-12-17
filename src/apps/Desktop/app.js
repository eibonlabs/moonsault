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
    // the desktop fills the whole page, so the layout is only the page
    layout: `
    <div id="page"></div>`
});
