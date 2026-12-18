import { setupApp } from '../../lib/moonsault.js';

import { config } from './config.js';

import { localization } from './localization.js';

import { routes, defaultRoute, errorRoute } from './routes.js';

// static components (outside of the #page element)
import './components/Header/index.js';
import './components/TodoStats/index.js';
import './components/Footer/index.js';

// use the language chosen on the settings page, if there is one (setupApp
// maps it to the closest language in localization.js, e.g. en-US to en; one
// that isn't there at all is kept as it is)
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
    layout: `
    <c-header></c-header>
    <c-todo-stats></c-todo-stats>
    <main id="page"></main>
    <c-footer></c-footer>`
});
