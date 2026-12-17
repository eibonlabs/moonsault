/* import pages here */
import './pages/Error/index.js';
import './pages/Notes/index.js';

// each route (the part of the URL after #) shows a page. #/notes?id=... shows
// a note; each window of the app has its own URL, so each can show a different note
const routes = {
    '#/error': 'p-error',
    '#/notes': 'p-notes'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/notes';

// the route to show when the URL's route isn't in routes
const errorRoute = '#/error';

export { routes, defaultRoute, errorRoute };
