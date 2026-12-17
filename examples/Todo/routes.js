/* import pages here */
import './pages/Error/index.js';
import './pages/Home/index.js';
import './pages/About/index.js';
import './pages/Examples/index.js';
import './pages/Desktop/index.js';
import './pages/Messages/index.js';
import './pages/Active/index.js';
import './pages/Completed/index.js';
import './pages/Detail/index.js';
import './pages/Settings/index.js';

// each route (the part of the URL after #) shows a page
const routes = {
    '#/error': 'p-error',
    '#/home': 'p-home',
    '#/about': 'p-about',
    '#/examples': 'p-examples',
    '#/desktop': 'p-desktop',
    '#/messages': 'p-messages',
    '#/active': 'p-active',
    '#/completed': 'p-completed',
    '#/detail': 'p-detail',
    '#/settings': 'p-settings'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/home';

// the route to show when the URL's route isn't in routes
const errorRoute = '#/error';

export { routes, defaultRoute, errorRoute };
