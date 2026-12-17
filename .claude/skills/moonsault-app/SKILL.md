---
name: moonsault-app
description: Build or change an app with the moonsault framework (web components, ES modules, no build, no npm packages). Use whenever someone asks to create an application, page, component, form, list, dashboard, or backend service in this repository, or to change anything under src/apps/.
---

# Building moonsault apps

moonsault apps are **plain JavaScript modules and native web components** that
browsers run as they are. They're built for restricted networks: no build step
is needed, nothing is downloaded from the internet, and every app works under a
strict Content Security Policy (`default-src 'self'`).

Write every app the moonsault way. Never mix in another framework or toolchain:
no React, Vue, Angular, Svelte, Lit, jQuery, JSX, TypeScript, Sass, Tailwind,
npm installs, CDNs, or bundler-only syntax. If something seems to need one of
them, build it with web standards instead (see [recipes](reference/recipes.md)),
or explain the trade-off to the developer and ask.

Specialised libraries (a 3D globe like Cesium, charts, PDF rendering) are fine
when the developer wants one: they're **copied into the app's `assets/lib/`**,
listed in `assets/lib/libraries.json`, and loaded with a relative path. Follow
"Third-party libraries" in [recipes](reference/recipes.md).

## Workflow

1. **Look first.** `node create list` shows the apps; `node create list APP`
   shows an app's components, pages, and routes. Read the parts you'll change.
2. **Create files with the create tool**, never by hand. It names things
   correctly, copies the right boilerplate, and adds routes:
   - `node create app NAME` (add `--default` to make it the site's default app).
     Leave out `--demo` for real apps: it adds example pages and components
     you'd have to delete. `--desktop` makes a desktop that opens the site's
     other apps in windows (`docs/wiki/Desktop.md`).
   - `node create install` lists finished apps that can be copied in (the
     examples, and the developer's own `APP_SOURCES` folders);
     `node create install APP` copies one. `--trust` is the developer's
     decision: ask before you add it, and say whose app it is.
   - `node create page APP NAME`: makes `pages/NAME` with `<p-kebab-name>` and
     adds the route `#/kebab-name` to `routes.js`
   - `node create component APP NAME`: makes `components/NAME` with `<c-kebab-name>`
   - Names are PascalCase letters and numbers: `TodoList`, `ShoppingCart`.
3. **Fill in the files** (`html.js`, `css.js`, `index.js`) following
   [the API](reference/api.md) and [recipes](reference/recipes.md).
   **Document as you write**: every function, class method, and backend route
   gets a `/** ... */` comment right above it (see
   [Documentation comments](reference/api.md#documentation-comments)). Always,
   even for small or obvious ones.
4. **Give a new app its identity** in `index.html`: a `<title>`, a one-line
   `<meta name="description">`, and **its own icon**. New apps start with the
   starter's generic `favicon.png`; unless the developer gave you an icon, draw
   one as `favicon.svg` and link it (see [An app's icon](reference/recipes.md#an-apps-icon)).
   The site's app list and the desktop's launcher show all three, and the
   browser tab has the title and icon, also when it's the site's default app.
5. **Check the app** and fix everything it reports, errors and warnings:
   `node create check APP` (or `npm run check` for every app). It catches other
   frameworks, npm imports, inline scripts and styles, outside URLs, naming and
   routing mistakes, and missing translations. Don't finish with errors.
6. **Try it:** `npm run start:nobuild` and open `http://127.0.0.1:8080/apps/APP/`
   (`http://127.0.0.1:8080/apps/` lists every app).
   If that port is in use, choose another: `PORT=8090 npm run start:nobuild`.
   Use `CSP=strict npm run start:nobuild` to confirm it works under a strict
   Content Security Policy.
   "Test Accessibility" in the Validation tab of moonsault create (`/create`)
   tests every page for people who use a keyboard or a screen reader, or need
   clear contrast; see [what it expects](reference/rules.md#not-checked-but-expected).

## The shape of an app

```
src/apps/MyApp/
  index.html          <body data-app="MyApp">, loads ../../lib/moonsault.js
  app.js              setupApp({ config, localization, routes, defaultRoute, errorRoute, layout })
  routes.js           imports pages; exports routes, defaultRoute, errorRoute
  config.js           settings (export { config }), read as moonsault.config
  localization.js     text for each language (export { localization })
  assets/css/app.css  styles for the whole app
  assets/lib/         third-party libraries copied in, one folder each, listed in libraries.json
  components/Name/    index.js, html.js, css.js   -> <c-name>
  pages/Name/         index.js, html.js, css.js   -> <p-name>, shown by a route
  api/services.js     optional backend (Node.js): module.exports = { start }
  data/               what the backend saves: only through start's dataDir
                      (never served, built, committed, or checked)
```

Every component and page is three files. Copy this shape exactly
(`create/Template/components/_TEMPLATE_/` is the source):

```js
// index.js
const componentName = 'c-order-summary';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

customElements.define(componentName, class extends HTMLElement {
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return; // already built (the element was moved), so skip setup
        }
        // one-time setup: find elements, add listeners, bind data, load data
        this.refresh();
    }

    /**
     * Loads the order again and shows its items.
     *
     * @returns {Promise<void>}
     */
    async refresh() {
        // ...
    }
});
```

```js
// html.js: markup only (no <script>, no style="", no onclick="")
const html = `
<h2 data-localize="orderSummaryTitle">Order summary</h2>
<ul class="items"></ul>
`;
export default html;
```

```js
// css.js: rules start with the element name
const css = `
c-order-summary {
    display: block;
}
c-order-summary .items {
    padding: 0;
}
`;
export default css;
```

A component whose `disconnectedCallback` removes listeners on `document` or
`window`, or stops a timer, adds them back on every connect instead, with its
one-time setup in `if (buildComponent(html, css, this)) { ... }`. See
`buildComponent` in [the API](reference/api.md).

## Rules that keep apps working

The full list, with reasons, is in [rules](reference/rules.md). In short:

- Import only the app's own files and `../../../../lib/*.js` (from a component;
  `../../lib/` from `app.js`), always with the `.js` extension.
- No inline code or styles in templates: use `addEventListener` and classes
  (or `element.style.x =` from JavaScript).
- Use the framework's API: `buildComponent`, `moonsault.navigate`,
  `moonsault.params`, `bind`, `data-localize`, `moonsault.getComponent`,
  `moonsault.setLanguage`. Don't build a second router, state library, or
  templating system.
- Fetch only from the app's own server: `` `${moonsault.currentAppPath}api/...` ``.
  Put any other server's address in `config.js`.
- Images and other files in a template, in `css.js`, or loaded from code start
  with the app's path: `${moonsault.currentAppPath}assets/images/plan.png`.
  `src="assets/..."` isn't found when the app is the site's default app. (In
  `app.css`, use paths relative to that file.) See
  [Images, fonts, and other files](reference/recipes.md#images-fonts-and-other-files).
- Text the user sees goes in `localization.js` (every language gets every key)
  and is shown with `data-localize="key"`, on an element with nothing else in
  it: the text replaces everything inside. A label's text goes in its own
  `<span data-localize="...">` next to the field.
- Use `textContent` (or `bind`) for data. Never put data into `innerHTML`.
- Ask, confirm, and tell with a `<dialog>` in `html.js`, never the browser's
  `alert()`, `confirm()`, or `prompt()`: those ignore the theme and the
  language, and their OK and Cancel don't answer the question. Name the
  buttons for what they do (`Delete item`, `Cancel`). See
  [Dialogs](reference/recipes.md#dialogs).
- Backend services run only on moonsault's development server. They aren't part
  of what's deployed, so an app that depends on one needs the same endpoints
  from the organization's real backend. Tell the developer when you add one.
- A backend service saves files only in the app's own data folder: the
  `dataDir` that `start(app, appName, { dataDir })` receives
  (`src/apps/APP/data/`). Never in the project root, the current folder,
  `api/`, or a path from a setting.
- **Always document.** Every function, class method, getter, and setter gets a
  `/** ... */` comment right above it: what it does, then
  `@param {type} name - What it is.` for each parameter and
  `@returns {type} What it is.` Every backend route gets one too, with
  `@endpoint METHOD /api/path`, `@path`/`@query`/`@body` for what it takes,
  and a `@response` for each status it sends, so it shows in the API explorer
  at `/api/docs/`. Class fields that hold a function (`render = () => ...`)
  count as methods, and an exported object's methods (a store's) need one
  too. Only lifecycle callbacks (`connectedCallback`, ...) and
  `#private` methods may go without. The checker warns about anything missing.
- Use the site's theme: elements are already styled in light and dark mode, so
  write CSS for layout and use `var(--m-text-muted)`, `var(--m-surface)`, and
  the other `--m-*` properties for colours (see [the API](reference/api.md#the-theme)).

## Where to look

- [reference/api.md](reference/api.md): everything the framework provides.
- [reference/recipes.md](reference/recipes.md): lists, forms, data from a
  service, URL parameters, events between components, languages, backend services.
- [reference/rules.md](reference/rules.md): what the checker enforces, and why.
- `examples/Todo/`: a complete, idiomatic app (store module, forms, lists,
  detail page with URL parameters, backend service, two languages).
- `examples/Notes/`: an app made for a desktop: a backend service that keeps
  each note as a file (with conflict checks), saving as you type, windows kept
  in step (`BroadcastChannel`, and checking the server), the window's title
  from the app (`desktop.setTitle`), and a `<dialog>`.
- `examples/EquipmentCheckout/`: lending out equipment: photos that people
  choose, dialogs with fields, search as you type with filters in the URL, a
  summary kept up to date, changes by two people at once, and two languages.
- `create/Template/`: what every new app starts from (Home and Error pages,
  Header and Footer).
- `create/Demo/`: the example pages, components, and services that
  `--demo` adds. Good examples of each moonsault feature.
- `create/Desktop/`: what `--desktop` adds: a desktop page, launcher, and clock
  that open the site's apps in windows.
- `docs/wiki/`: the developer documentation.
