These packages are used by the development tools, which run in Node.js. None of them are part of your apps.

- **No packages are required.** The development server (`server/http-app.js`), the build (`build/build.js`), moonsault create, the API reference (`build/docs.js`, `npm run docs`), and the API explorer for backend services (`server/api-docs.js`, at `/api/docs/`) are moonsault's own code, using only Node.js. They read the documentation comments with `server/doc-comments.js` (see [Documenting Code](Documenting-Code.md)).
- **[eslint](https://eslint.org)** (development only): linting moonsault itself.
- **[@playwright/test](https://playwright.dev)** (development only): the browser tests. See [Testing](Testing.md).

moonsault create (the GUI and the `node create` command line app) only uses Node.js itself.

Nothing needs installing to use moonsault; `npm install` adds the development tools above. See [Restricted and Offline Environments](Restricted-and-Offline-Environments.md).
