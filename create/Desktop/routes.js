/* import pages here */
import './pages/Desktop/index.js';

// each route (the part of the URL after #) shows a page; the desktop has one
const routes = {
    '#/desktop': 'p-desktop'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/desktop';

// the route to show when the URL's route isn't in routes: the desktop too,
// e.g. for an old link to another app's page
const errorRoute = '#/desktop';

export { routes, defaultRoute, errorRoute };
