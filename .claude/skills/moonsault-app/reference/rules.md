# moonsault rules

`node create check APP` enforces these. The rule id is shown with each
problem. Errors must be fixed; warnings should be.

## Only moonsault and web standards

| rule | why |
| --- | --- |
| `foreign-framework` | React, hooks, JSX, Vue, Angular, Lit, Preact, jQuery. Apps are web components with `buildComponent`, `bind`, and the router. Mixing frameworks makes apps that need a build, can't be maintained by the next team, and don't work under the Content Security Policy. |
| `bare-import`, `npm-package` | `import x from 'package'` and `package.json` in an app. Browsers can't resolve package names without a build, and restricted networks often can't install packages. Copy a library into `assets/lib` instead (its own files, `package.json` included, are fine there). |
| `build-only-file` | `.ts`, `.tsx`, `.jsx`, `.vue`, `.svelte`, `.scss`, `.less`, ... need a compiler. |
| `import-extension` | Browsers need the full file name: `'./html.js'`, not `'./html'`. |
| `import-outside-app`, `missing-import` | Apps import only their own files and the moonsault library, so each app can be copied and built on its own. |
| `require-in-browser` | `require()` is Node.js; front-end code uses `import`. |
| `library-bare-import` | A library the app imports imports another by npm package name. Browsers can't load it without a build, and import maps are inline scripts. Use the library's single-file build or change the import to a relative path (and note it in `libraries.json`). |
| `library-unlisted` (warning), `library-list` | Every file or folder in `assets/lib` is listed in `assets/lib/libraries.json` with its `version`, `license`, and `source` (and `changes` made to it), so reviewers can see what's in the app and updates don't lose changes. |
| `windows-import` (warning) | An app that uses `<m-desktop>`, `<m-window>`, or `<m-taskbar>` imports `lib/windows.js` in the page or component that uses them; without it they're plain elements and the content shows with no window around it. |
| `shadow-dom` (warning) | moonsault uses the regular DOM so `app.css`, component CSS, and `data-localize` apply. |

## Content Security Policy

Apps must run under `default-src 'self'`.

| rule | why |
| --- | --- |
| `inline-script`, `inline-style-element` | `<script>` and `<style>` in templates are blocked. Code goes in `index.js`, CSS in `css.js`. |
| `inline-style-attribute`, `inline-attribute` | `style=""` is blocked. Use classes, or `element.style.x` from code. |
| `inline-event-handler`, `javascript-url` | `onclick=""` and `javascript:` are blocked. Use `addEventListener`. |
| `eval` | `eval()` and `new Function()` are blocked (and unsafe). |
| `document-write` | Doesn't work with modules. |

## No outside connections

| rule | why |
| --- | --- |
| `remote-import`, `remote-css` | Code, fonts, images, and stylesheets from other servers aren't reachable on isolated networks. Copy them into the app. |
| `library-remote-url` (warning) | A library in `assets/lib` loads something from another server. Make sure the app doesn't use it, or copy it in. |
| `asset-path` (warning) | `src="assets/a.png"` in a template, `url(...)` in `css.js`, and `fetch('api/...')` are relative to the page's address. When the app is the site's default app, the page is the site's own `index.html`, so they aren't found. Start them with `${moonsault.currentAppPath}`; see [Images, fonts, and other files](recipes.md#images-fonts-and-other-files). |
| `absolute-url` (warning) | Use `moonsault.currentAppPath` for the app's own files and services; put addresses of other (internal) servers in `config.js`. |

## Safety

| rule | why |
| --- | --- |
| `innerhtml-interpolation` (warning) | `innerHTML` with `${...}` can inject HTML from data. Use `textContent`, create elements, or `bind`. |
| `import-service` | `api/` is server code. It isn't served to browsers; call it with `fetch`. |
| `service-entry` | `api/services.js` must be CommonJS: `module.exports = { start }`. |
| `service-express` | Services use the `app` the server gives them; Express isn't installed. |
| `service-package` (warning) | Services need only Node.js's own modules; any other package must be approved and installed wherever the server runs. |
| `service-stop` (warning) | A service that uses `setInterval`, `fs.watch`, or `.listen()` exports `stop()` from `api/services.js` (`module.exports = { start, stop }`), ending it when the service is stopped or restarted, or the app is deleted. |
| `data-dir` (warning) | Service code that writes files saves them in the app's own data folder, the `dataDir` that `start(app, appName, { dataDir })` receives (`src/apps/APP/data/`), so the app stays one folder and its data is never served, built, or committed. |

## Structure and naming

| rule | why |
| --- | --- |
| `required-file` | `index.html`, `app.js`, `routes.js`, `config.js`, `localization.js`, `assets/css/app.css`. |
| `component-files` | Each component or page folder has `index.js`, `html.js`, `css.js`. |
| `define-element`, `element-name`, `duplicate-element` | Components are `c-` + the folder name in kebab-case (`TodoList` → `c-todo-list`); pages are `p-...`. Each name is defined once. |
| `build-component` | `connectedCallback` calls `buildComponent(html, css, this)`: three arguments. |
| `build-guard` (warning) | `if (!buildComponent(html, css, this)) { return; }`, so moving an element doesn't set it up (or add its listeners) twice. A component whose `disconnectedCallback` removes listeners or stops timers adds them back on every connect instead, with any one-time setup in `if (buildComponent(html, css, this)) { ... }`; it may call `buildComponent` on its own line when nothing is set up once. |
| `routes`, `route-format`, `route-page-missing`, `route-import-missing`, `page-unused` | Routes look like `'#/kebab-name'`, point to a page that exists and is imported in `routes.js`, and `defaultRoute` and `errorRoute` are exported and are routes. |
| `setup-app` | `app.js` calls `setupApp`, and the layout has `<div id="page"></div>`. |
| `index-html` | `<body data-app="AppName">`, and no inline scripts or styles. |
| `app-icon` (warning) | `index.html` links an icon of the app's own (e.g. `<link rel="icon" href="favicon.svg">`), not the starter's generic `favicon.png`. New apps get this warning until they have one; see [An app's icon](recipes.md#an-apps-icon). |
| `instances` (warning) | `<meta name="moonsault-instances">` in `index.html` is `content="single"` or `content="multiple"`; anything else counts as multiple. |
| `localization`, `localization-key`, `localization-incomplete` | Every `data-localize` key has text in every language. |
| `localize-text` (warning) | `data-localize` replaces everything inside its element with the text, so `<label data-localize="name">Name <input></label>` loses its input: give the text its own `<span>`. On an element without text (`<input>`, `<img>`) it does nothing: set the `placeholder` or `alt` from code. See [Text and languages](recipes.md#text-and-languages). |

## The site's look

| rule | why |
| --- | --- |
| `native-dialog` (warning) | `alert()`, `confirm()`, and `prompt()` are the browser's own dialogs: they ignore the site's theme and mode and the app's language, stop the page, and only offer OK and Cancel, which don't answer a yes-or-no question. Use a `<dialog>` with a `<form method="dialog">` and buttons named for what they do; see [Dialogs](recipes.md#dialogs). |

## Documentation

| rule | why |
| --- | --- |
| `doc-missing` (warning) | Every function, class method, getter, and setter has a `/** ... */` comment right above it, including class fields that hold a function (`render = () => ...`) and the methods of an object the module exports, such as a store (custom element lifecycle callbacks, `#private` methods, and objects a module keeps to itself are exempt). The next person, and the next assistant, can read what it does and how to call it without working it out from the code. |
| `endpoint-missing` (warning) | Every route a service registers (`app.get(...)`, ...) has an `@endpoint` comment, so it appears in the API explorer at `/api/docs/`. |
| `doc-comment` (warning) | A comment can be read: tags that exist, a `{type}` on each `@param`, `@param` names that match the parameters, a `@param` for every parameter, an endpoint with a description and a `@response`. |
| `doc-swagger` | Swagger (OpenAPI YAML) comments aren't read any more: describe endpoints with `@endpoint`, `@path`, `@query`, `@body`, `@response`, and `@typedef`. |

## Not checked, but expected

- Use the create tool to add apps, pages, and components.
- Every app has its own icon (`favicon.svg`, linked with `<link rel="icon">`),
  a `<title>`, and a description, rather than the starter's.
- Keep components small and focused; share data through a store module.
- Show loading and error states in the page.
- Make the app accessible (WCAG 2.2, A and AA). "Test Accessibility" in
  moonsault create's Validation tab tests every page in a browser, which
  `node create check` can't; write the code so it finds nothing:
  - semantic HTML: `<button>` for actions and `<a href>` for links (never a
    clickable `<div>`), `<nav>`, `<main>`, headings, `<li>` in lists, `<th>` in
    tables;
  - a `<label>` with every field, not only a placeholder. A `<label>` belongs
    to the first field in it, and `<output>` counts as one: use `for` then;
  - a name for buttons and links with only an icon (`aria-label`), `alt` on
    every `<img>` (`alt=""` for decoration), `title` on an `<iframe>`, and
    `aria-labelledby` on a `<dialog>`;
  - text with a contrast of 4.5:1 in light and dark mode: the theme's
    text colours and status colours have it on its backgrounds. Don't fade text
    with `opacity`, which takes it away again.
- Use the site's theme (`--m-*` custom properties, and the `primary`,
  `danger`, and `quiet` button classes) instead of colours and button styles
  of your own, so every app looks alike and works in light and dark mode.
- No secrets in front-end code or `config.js`; they belong in the server's
  environment (`.env.local`), read by backend services via `process.env`.
