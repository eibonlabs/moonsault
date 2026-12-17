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
