The `routes.js` module sets up all of the routes available in your application. It imports the pages (and, through them, their components), and maps each route to the page component that is shown for it. A route is the part of the URL after the `#`, like `#/about`. Pages are shown in the `#page` element that is defined in [app.js](Application-app.js.md).

```
/* import pages here */
import './pages/Error/index.js';
import './pages/Home/index.js';
import './pages/About/index.js';
import './pages/ShoppingCart/index.js';

// each route (the part of the URL after #) shows a page
const routes = {
    '#/error': 'p-error',
    '#/home': 'p-home',
    '#/about': 'p-about',
    '#/shopping-cart': 'p-shopping-cart'
};

// the route to show when the URL doesn't have one
const defaultRoute = '#/home';

// the route to show when the URL's route isn't in routes
const errorRoute = '#/error';

export { routes, defaultRoute, errorRoute };
```

- **`routes`**: route → page component name.
- **`defaultRoute`**: shown when someone opens the app without a route (e.g. `http://localhost:8080/`). The URL is changed to this route.
- **`errorRoute`**: shown when the route in the URL isn't in `routes`. The URL keeps the route that was asked for.

`defaultRoute` and `errorRoute` are passed to `setupApp` in `app.js`. Both are optional; see [app.js](Application-app.js.md) for what happens without them.

When a page is imported through the routes module, all of the components it imports are imported too. This means that all components for the application are ready to use when the application starts.

## Adding Routes

**Routes are added for you when you create a page with the moonsault create GUI or command line app.** A page named `ShoppingCart` gets the route `#/shopping-cart`, shows the `<p-shopping-cart>` component, and is imported from `./pages/ShoppingCart/index.js`.

You can also edit this file by hand. The create tools add the new import after the last `import` line and the new route at the end of `const routes = { ... }`, matching your quotes and indentation. If they can't understand the file (for example, if you renamed `routes`), they don't change anything and tell you what to add yourself.
