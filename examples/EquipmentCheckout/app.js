import { setupApp } from '../../lib/moonsault.js';

import { config } from './config.js';

import { localization } from './localization.js';

import { routes, defaultRoute, errorRoute } from './routes.js';

// components used outside of the #page element
import './components/Header/index.js';
import './components/StatusSummary/index.js';

// use the language chosen in the header, if there is one
const savedLanguage = localStorage.getItem(config.languageStorageKey);
if (savedLanguage) {
    moonsault.language = savedLanguage;
}

setupApp({
    config: config,
    localization: localization,
    routes: routes,
    defaultRoute: defaultRoute,
    errorRoute: errorRoute,
    // pages are shown in the element with id="page"
    layout: `
    <c-header></c-header>
    <c-status-summary></c-status-summary>
    <main id="page"></main>`
});
