The moonsault framework allows developers to host multiple applications under one framework. These applications are stored in the src/apps directory.

The default application (defined in the body tag of `src/index.html`) will get loaded when navigating to [http://localhost:8080](http://localhost:8080), but you can also go directly to an application through the url using the following pattern `http://localhost:8080/apps/APP_NAME`.

Within each application is a common set of directories and initial files:

- api (backend services for moonsault's server; see [Backend Services](Backend-Services.md))
  - services.js
  - services
- data (private folder where the app's backend services save data; never served or built)
- assets
  - css
    - app.css
  - fonts
  - lib
- components
  - ComponentName
    - css.js
    - html.js
    - index.js
- pages
  - PageName
    - css.js
    - html.js
    - index.js
- app.js
- config.js
- favicon.png
- index.html
- localization.js
- routes.js

The moonsault API is available through the `moonsault` object. Type `moonsault` into your web developer tools to see the public portions of the API!

## The `moonsault` Object

| Property or method | Description |
| --- | --- |
| `moonsault.navigate(route, params, { replace })` | Go to a route with URL parameters. See [Building a Route and Navigating](Building-a-Route-and-Navigating.md). |
| `moonsault.params` | The current route's URL parameters (read-only). Change them with `navigate`. See [Setting Route Parameters](Setting-Route-Parameters.md). |
| `moonsault.getComponent(selector)` / `getComponents(selector)` | Find components to call their methods. See [Components and Pages](Application-Components-and-Pages.md#finding-components-and-calling-their-methods). |
| `moonsault.setLanguage(language)` | Change the language without reloading. See [localization.js](Application-localization.js.md). |
| `moonsault.config` | The app's [config.js](Application-config.js.md). |
| `moonsault.language` / `moonsault.localization` | The current language and the app's localization data. |
| `moonsault.currentApp` / `moonsault.currentAppPath` | The app's name, and the URL of its folder (use it to load the app's files and call its services). |
| `moonsault.routes`, `currentRoute`, `previousRoute`, `defaultRoute`, `errorRoute` | Routing information. |
| `moonsault.theme`, `moonsault.themes`, `moonsault.mode`, `moonsault.scheme` | The current site theme, available themes, mode choice (`system`/`light`/`dark`), and active colour scheme (`light`/`dark`). See [Theme](Theme.md). |
| `moonsault.setTheme(name)` / `moonsault.setMode(mode)` | Change the site's theme or light/dark mode across every open window. See [Theme](Theme.md). |
| `moonsault.electron` | `true` when running in Electron. |

Functions and elements that components import:

| Import | Description |
| --- | --- |
| `buildComponent(html, css, this)` from `lib/moonsault.js` | Sets up a component. See [Components and Pages](Application-Components-and-Pages.md). |
| `bind(object, property, value, ...targets)` from `lib/bind.js` | Data binding. See [Data Binding](Examples-Data-Binding-(Beta).md). |
| `localize(element)` from `lib/localize.js` | Translates `data-localize` elements inside a dynamically created element. See [localization.js](Application-localization.js.md). |
| `lib/windows.js` | Registers `<m-desktop>`, `<m-window>`, and `<m-taskbar>`. See [Windows](Windows.md). |
| `desktop`, `MessageHub` from `lib/messages.js` | Messaging between apps in a desktop. See [Messages Between Apps](Messages-Between-Apps.md). |
| `setupApp(settings)` from `lib/moonsault.js` | Starts the app, in [app.js](Application-app.js.md). |