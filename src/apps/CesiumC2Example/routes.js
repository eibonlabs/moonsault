/* import pages here */
import './pages/Error/index.js';
import './pages/Operations/index.js';

// each route (the part of the URL after #) shows a page
const routes = {
    '#/error': 'p-error',
    '#/operations': 'p-operations'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/operations';

// the route to show when the URL's route isn't in routes
const errorRoute = '#/error';

export { routes, defaultRoute, errorRoute };
