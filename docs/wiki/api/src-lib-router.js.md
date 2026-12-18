# src/lib/router.js

[API reference](Home.md) › Framework

Hash-based router. Routes look like `#/about`. URL parameters go
after the route, inside the hash: `#/detail?id=3`. The page for the current
route is shown in the element with `id="page"`.

## Exports

### `getAnimationTime(element)`

Returns how long the animations running on an element take, in ms: the
longest duration plus delay among them, or 0 if it has no animation.

| Parameter | Type | Description |
| --- | --- | --- |
| `element` | `HTMLElement` | The element, e.g. the #page element. |

**Returns** `number`: The time in ms.

<sub>`src/lib/router.js:21`</sub>

### `buildQueryString(params)`

Builds a query string (including the leading `?`) from an object
of parameters. Names and values are URL encoded. Returns an empty string when
there are no parameters.

| Parameter | Type | Description |
| --- | --- | --- |
| `params` | `object` | Key/value pairs. |

**Returns** `string`

<sub>`src/lib/router.js:148`</sub>

### `parseQueryString(queryString)`

Parses a query string (without the leading `?`) into an object.
Names and values are URL decoded, with `+` read as a space; a name or value
that isn't valid URL encoding is kept as it is. Values may contain `=`, and
a name without `=` gets an empty value.

| Parameter | Type | Description |
| --- | --- | --- |
| `queryString` | `string` | The query string, e.g. `id=3&page=2`. |

**Returns** `object`: The parameters: name and value (always a string).

<sub>`src/lib/router.js:164`</sub>

### `navigate(route, [params], [options])`

Navigates to a route with the given URL parameters, e.g.
`moonsault.navigate('#/detail', { id: 3 })`. The URL gets exactly the
parameters passed in; call it without parameters to navigate without any.
To keep the current parameters and change one, spread them:
`moonsault.navigate(moonsault.currentRoute, { ...moonsault.params, page: 2 })`.

Each call adds an entry to the browser's history. With `replace`, the
current entry is changed instead, so the back button doesn't stop at every
step: for a search that follows typing, for example.

| Parameter | Type | Description |
| --- | --- | --- |
| `route` | `string` | The route to navigate to, e.g. `#/home`. |
| `params` (optional) | `object` | URL parameters. |
| `options` (optional) | `object` |  |
| `options.replace` (optional) | `boolean` | Changes the current history entry instead of adding one. Default: `false`. |

<sub>`src/lib/router.js:213`</sub>

### `setParamsFromUrl()`

Reads the parameters from the URL into `moonsault.params`.
Parameters are the part of the hash after `?`, e.g. `#/detail?id=3`.

<sub>`src/lib/router.js:227`</sub>

### `getRouteFromURL()`

Reads the route from the page's address.

**Returns** `string`: The route in the URL, e.g. `#/about`, or '' if there is none.

<sub>`src/lib/router.js:238`</sub>

### `startRouter()`

Shows the page for the current URL, and the page for each new route when
the URL's hash changes. Called once by `setupApp`.

<sub>`src/lib/router.js:288`</sub>

## Inside the module

### `MAX_TRANSITION_TIME`

Longest a page transition may take before the page is swapped anyway (ms).

<sub>`src/lib/router.js:9`</sub>

### `cancelPendingSwap`

Cancels a page swap that is waiting for the "out" transition to end.

<sub>`src/lib/router.js:12`</sub>

### `showPage(pageElement, page, route)`

Replaces the current page with a new one.

| Parameter | Type | Description |
| --- | --- | --- |
| `pageElement` | `HTMLElement` | The #page element. |
| `page` | `string` | Tag name of the page component. |
| `route` | `string` | The route being shown. |

<sub>`src/lib/router.js:39`</sub>

### `callHashChangeMethods()`

Calls the method named in the data-on-hash-change attribute of every
component on the page. Used when only the URL parameters change.

<sub>`src/lib/router.js:51`</sub>

### `setPage(page, route)`

Shows the page for a route, after reading the URL parameters into
`moonsault.params`.

If the route is the one already shown, only the URL parameters changed:
the page stays, and the `data-on-hash-change` methods of the components are
called.

If the #page element has an "out" animation (see the Page Transitions wiki
page), the new page is shown when it ends. If `animationend` never comes
(e.g. the tab is in the background), the page is swapped anyway after the
animation's time plus 100 ms (at most 2 seconds). Without an animation, the
new page is shown straight away.

| Parameter | Type | Description |
| --- | --- | --- |
| `page` | `string` | Tag name of the page component. |
| `route` | `string` | The route being shown. |

<sub>`src/lib/router.js:79`</sub>

### `safeDecode(value)`

Decodes a URL component, leaving it as it is if it isn't valid encoding.

| Parameter | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |

**Returns** `string`

<sub>`src/lib/router.js:189`</sub>

### `getDefaultRoute()`

Gives the route to show when the address has none.

**Returns** `string`: The route to show when the URL has none: `defaultRoute` from routes.js, or else the first route that isn't the error route.

<sub>`src/lib/router.js:254`</sub>

### `resolveRoute()`

Shows the page for the route in the URL: the default route when there's
none (replacing the URL), or the error route's page for an unknown route.

<sub>`src/lib/router.js:261`</sub>
