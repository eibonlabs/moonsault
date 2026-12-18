/**
 * @module router
 * @description Hash-based router. Routes look like `#/about`. URL parameters go
 * after the route, inside the hash: `#/detail?id=3`. The page for the current
 * route is shown in the element with `id="page"`.
 */

/** Longest a page transition may take before the page is swapped anyway (ms). */
const MAX_TRANSITION_TIME = 2000;

/** Cancels a page swap that is waiting for the "out" transition to end. */
let cancelPendingSwap = null;

/**
 * Returns how long the animations running on an element take, in ms: the
 * longest duration plus delay among them, or 0 if it has no animation.
 *
 * @param {HTMLElement} element - The element, e.g. the #page element.
 * @returns {number} The time in ms.
 */
const getAnimationTime = (element) => {
    const style = getComputedStyle(element);
    if (!style.animationName || style.animationName === 'none') {
        return 0;
    }
    const toMs = (value) => (value.trim().endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000) || 0;
    const durations = style.animationDuration.split(',').map(toMs);
    const delays = style.animationDelay.split(',').map(toMs);
    return Math.max(0, ...durations.map((duration, i) => duration + (delays[i] || 0)));
};

/**
 * Replaces the current page with a new one.
 *
 * @param {HTMLElement} pageElement - The #page element.
 * @param {string} page - Tag name of the page component.
 * @param {string} route - The route being shown.
 */
const showPage = (pageElement, page, route) => {
    window.scrollTo(0, 0);
    pageElement.scrollTo(0, 0);
    pageElement.replaceChildren(document.createElement(page));
    pageElement.setAttribute('data-transition', 'in');
    pageElement.setAttribute('data-current-route', route);
};

/**
 * Calls the method named in the data-on-hash-change attribute of every
 * component on the page. Used when only the URL parameters change.
 */
const callHashChangeMethods = () => {
    for (const component of document.querySelectorAll('[data-on-hash-change]')) {
        const methodName = component.getAttribute('data-on-hash-change');
        if (typeof component[methodName] === 'function') {
            component[methodName]();
        } else {
            console.warn(`moonsault: ${component.localName} has data-on-hash-change="${methodName}", but no ${methodName}() method.`);
        }
    }
};

/**
 * Shows the page for a route, after reading the URL parameters into
 * `moonsault.params`.
 *
 * If the route is the one already shown, only the URL parameters changed:
 * the page stays, and the `data-on-hash-change` methods of the components are
 * called.
 *
 * If the #page element has an "out" animation (see the Page Transitions wiki
 * page), the new page is shown when it ends. If `animationend` never comes
 * (e.g. the tab is in the background), the page is swapped anyway after the
 * animation's time plus 100 ms (at most 2 seconds). Without an animation, the
 * new page is shown straight away.
 *
 * @param {string} page - Tag name of the page component.
 * @param {string} route - The route being shown.
 */
const setPage = (page, route) => {
    const pageElement = document.querySelector('#page');
    if (!pageElement) {
        console.error('moonsault: the app layout needs an element with id="page" to show pages in.');
        return;
    }
    const currentRoute = pageElement.getAttribute('data-current-route');

    if (cancelPendingSwap) {
        cancelPendingSwap();
        pageElement.setAttribute('data-transition', 'in');
        // force reflow so switching back to 'out' below restarts the CSS animation
        void pageElement.offsetWidth;
    }

    // same route: only the URL parameters changed (a link, navigate(), or the
    // back button), so read them again and let components update
    if (currentRoute === route) {
        setParamsFromUrl();
        callHashChangeMethods();
        return;
    }

    setParamsFromUrl();

    // first page
    if (currentRoute === null) {
        showPage(pageElement, page, route);
        return;
    }

    moonsault.previousRoute = currentRoute;
    pageElement.setAttribute('data-transition', 'out');

    const animationTime = getAnimationTime(pageElement);
    if (animationTime === 0) {
        showPage(pageElement, page, route);
        return;
    }

    const swap = () => {
        cancelPendingSwap();
        showPage(pageElement, page, route);
    };
    // only the #page element's own animation, not ones bubbling up from the page
    const onAnimationEnd = (event) => {
        if (event.target === pageElement) {
            swap();
        }
    };
    // in case animationend never fires (e.g. the tab is in the background)
    const timer = setTimeout(swap, Math.min(animationTime + 100, MAX_TRANSITION_TIME));

    pageElement.addEventListener('animationend', onAnimationEnd);
    cancelPendingSwap = () => {
        pageElement.removeEventListener('animationend', onAnimationEnd);
        clearTimeout(timer);
        cancelPendingSwap = null;
    };
};

/**
 * Builds a query string (including the leading `?`) from an object
 * of parameters. Names and values are URL encoded. Returns an empty string when
 * there are no parameters.
 *
 * @param {object} params - Key/value pairs.
 * @returns {string}
 */
const buildQueryString = (params) => {
    const pairs = Object.keys(params).map((param) =>
        `${encodeURIComponent(param)}=${encodeURIComponent(params[param])}`
    );
    return pairs.length > 0 ? `?${pairs.join('&')}` : '';
};

/**
 * Parses a query string (without the leading `?`) into an object.
 * Names and values are URL decoded, with `+` read as a space; a name or value
 * that isn't valid URL encoding is kept as it is. Values may contain `=`, and
 * a name without `=` gets an empty value.
 *
 * @param {string} queryString - The query string, e.g. `id=3&page=2`.
 * @returns {object} The parameters: name and value (always a string).
 */
const parseQueryString = (queryString) => {
    const params = Object.create(null);
    if (!queryString) {
        return params;
    }
    for (const pair of queryString.split('&')) {
        if (pair === '') {
            continue;
        }
        const separator = pair.indexOf('=');
        const name = separator === -1 ? pair : pair.slice(0, separator);
        const value = separator === -1 ? '' : pair.slice(separator + 1);
        const decodedName = safeDecode(name);
        if (decodedName !== '__proto__') {
            params[decodedName] = safeDecode(value);
        }
    }
    return params;
};

/**
 * Decodes a URL component, leaving it as it is if it isn't valid encoding.
 * @param {string} value
 * @returns {string}
 */
const safeDecode = (value) => {
    try {
        return decodeURIComponent(value.replaceAll('+', ' '));
    } catch {
        return value;
    }
};

/**
 * Navigates to a route with the given URL parameters, e.g.
 * `moonsault.navigate('#/detail', { id: 3 })`. The URL gets exactly the
 * parameters passed in; call it without parameters to navigate without any.
 * To keep the current parameters and change one, spread them:
 * `moonsault.navigate(moonsault.currentRoute, { ...moonsault.params, page: 2 })`.
 *
 * Each call adds an entry to the browser's history. With `replace`, the
 * current entry is changed instead, so the back button doesn't stop at every
 * step: for a search that follows typing, for example.
 *
 * @param {string} route - The route to navigate to, e.g. `#/home`.
 * @param {object} [params] - URL parameters.
 * @param {object} [options]
 * @param {boolean} [options.replace=false] - Changes the current history entry instead of adding one.
 */
const navigate = (route, params = {}, { replace = false } = {}) => {
    const target = String(route).startsWith('#') ? String(route) : `#${route}`;
    const hash = `${target}${buildQueryString(params || {})}`;
    if (replace) {
        window.location.replace(`${window.location.pathname}${window.location.search}${hash}`);
    } else {
        window.location.hash = hash;
    }
};

/**
 * Reads the parameters from the URL into `moonsault.params`.
 * Parameters are the part of the hash after `?`, e.g. `#/detail?id=3`.
 */
const setParamsFromUrl = () => {
    const hash = new URL(window.location.href).hash;
    const separator = hash.indexOf('?');
    moonsault.params = Object.freeze(parseQueryString(separator === -1 ? '' : hash.slice(separator + 1)));
};

/**
 * Reads the route from the page's address.
 *
 * @returns {string} The route in the URL, e.g. `#/about`, or '' if there is none.
 */
const getRouteFromURL = () => {
    const url = new URL(window.location.href);

    if (url.hash.startsWith('#/')) {
        return url.hash.split('?')[0];
    } else {
        return '';
    }
};

/**
 * Gives the route to show when the address has none.
 *
 * @returns {string} The route to show when the URL has none: `defaultRoute`
 * from routes.js, or else the first route that isn't the error route.
 */
const getDefaultRoute = () => moonsault.defaultRoute
    || Object.keys(moonsault.routes).find((route) => route !== moonsault.errorRoute);

/**
 * Shows the page for the route in the URL: the default route when there's
 * none (replacing the URL), or the error route's page for an unknown route.
 */
const resolveRoute = () => {
    const route = getRouteFromURL();

    // no route: go to the default route. replace() keeps the back button from
    // returning to the URL without a route (which would just redirect again).
    if (route === '' || route === '#/') {
        const defaultRoute = getDefaultRoute();
        if (defaultRoute) {
            window.location.replace(`${window.location.pathname}${window.location.search}${defaultRoute}`);
        }
        return;
    }

    moonsault.currentRoute = route;

    const page = moonsault.routes[route] || moonsault.routes[moonsault.errorRoute];
    if (!page) {
        console.error(`moonsault: there is no page for ${route}, and no ${moonsault.errorRoute} route to show instead.`);
        return;
    }
    setPage(page, route);
};

/**
 * Shows the page for the current URL, and the page for each new route when
 * the URL's hash changes. Called once by `setupApp`.
 */
const startRouter = () => {
    window.addEventListener('hashchange', resolveRoute);
    resolveRoute();
}

export { startRouter, getRouteFromURL, navigate, buildQueryString, parseQueryString, setParamsFromUrl, getAnimationTime };
