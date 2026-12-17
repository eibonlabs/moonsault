/* import pages here */
import './pages/Error/index.js';
import './pages/Colors/index.js';
import './pages/Typography/index.js';
import './pages/Buttons/index.js';
import './pages/Forms/index.js';
import './pages/Components/index.js';

// each route (the part of the URL after #) shows a page: one for each part of the theme
const routes = {
    '#/error': 'p-error',
    '#/colors': 'p-colors',
    '#/typography': 'p-typography',
    '#/buttons': 'p-buttons',
    '#/forms': 'p-forms',
    '#/components': 'p-components'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/colors';

// the route to show when the URL's route isn't in routes
const errorRoute = '#/error';

export { routes, defaultRoute, errorRoute };
