# src/lib/site-bar.js

[API reference](Home.md) › Framework

`<m-site-bar>`: the bar across the top of moonsault's own
pages on the development server (moonsault create, the list of apps, the
wiki, and the API explorer). It has links to each of them, marks the one
being shown, a "View site" button that opens the site as a visitor sees
it (`/`: the default app, or the welcome screen), and the theme switch, so moving between them feels like
one place. It stays at the top while the page scrolls.

A page adds it with:

    <m-site-bar></m-site-bar>
    <script type="module" src="/lib/site-bar.js"></script>

Which link is marked comes from the address (`/create`, `/apps/`,
`/wiki/`, `/wiki/#api/...` for the API reference, `/api/docs/`). Its height
is `--m-site-bar-height` (56px), for pages that keep things just below it
on screen (`position: sticky; top: var(--m-site-bar-height)`).

## Exports

### `SECTIONS`

The links in the bar, in order: `id` (the section), `text` (the link's
text), `name` (shown after "moonsault" when it's the current section), and
`href` (the address).

<sub>`src/lib/site-bar.js:31`</sub>

### `sectionFor(pathname, [hash])`

Which section an address belongs to.

| Parameter | Type | Description |
| --- | --- | --- |
| `pathname` | `string` | e.g. `/wiki/`. |
| `hash` (optional) | `string` | e.g. `#api/src-lib-router.js`. Default: `''`. |

**Returns** `?string`: One of the `SECTIONS` ids, or null for any other page.

<sub>`src/lib/site-bar.js:46`</sub>

## Inside the module

### `MoonsaultSiteBar`

`<m-site-bar>`: links to moonsault create, the apps, the wiki, the API
reference, and the API explorer, with the theme switch. (Only in a
browser: this module is also imported by tests in Node.)

<sub>`src/lib/site-bar.js:156`</sub>
