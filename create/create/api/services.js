/**
 * @module create/create/api/services
 * @description The API behind moonsault create's page at `/create`: registers the apps, components, pages, themes, check, and install routes on the development server.
 */

const apps = require('./services/apps');
const components = require('./services/components');
const pages = require('./services/pages');
const check = require('./services/check');
const themes = require('./services/themes');
const install = require('./services/install');

/**
 * Registers moonsault create's API routes on the development server, by
 * calling `start` on the apps, components, pages, themes, check, and install services.
 *
 * @param {object} app - the server's app, for registering routes (see the Backend Services wiki page)
 * @param {object} options
 * @param {object} options.services - runs the apps' backend services (server/app-services.js)
 * @param {string} [options.siteDir] - the directory served to browsers (`public/` or `src/`)
 */
const start = (app, { services, siteDir } = {}) => {
    apps.start(app, { services, siteDir });
    components.start(app);
    pages.start(app);
    check.start(app);
    themes.start(app);
    install.start(app, { services });

    console.log(`started services for moonsault create`);
};

module.exports = { start }