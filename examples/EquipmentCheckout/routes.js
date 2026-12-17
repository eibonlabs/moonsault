/* import pages here */
import './pages/Error/index.js';
import './pages/Equipment/index.js';
import './pages/Item/index.js';
import './pages/EditItem/index.js';

// each route (the part of the URL after #) shows a page
const routes = {
    '#/error': 'p-error',
    '#/equipment': 'p-equipment',
    '#/item': 'p-item',
    '#/edit-item': 'p-edit-item'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/equipment';

// the route to show when the URL's route isn't in routes
const errorRoute = '#/error';

export { routes, defaultRoute, errorRoute };
