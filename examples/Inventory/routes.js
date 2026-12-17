/* import pages here */
import './pages/Error/index.js';
import './pages/Dashboard/index.js';
import './pages/Items/index.js';
import './pages/Item/index.js';

// each route (the part of the URL after #) shows a page
const routes = {
    '#/error': 'p-error',
    '#/dashboard': 'p-dashboard',
    '#/items': 'p-items',
    '#/item': 'p-item'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/dashboard';

// the route to show when the URL's route isn't in routes
const errorRoute = '#/error';

export { routes, defaultRoute, errorRoute };
