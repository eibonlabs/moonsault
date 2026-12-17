**The moonsault framework has no dependencies.** It's plain JavaScript modules that run in the browser, so your apps need nothing from npm.

The development tools that come with it need no packages either:

- **Required:** none. The development server, the build, moonsault create, the API reference (`npm run docs`), and the API explorer for backend services (`/api/docs/`) use only Node.js.
- **Only for working on moonsault itself:** [eslint](https://eslint.org) (linting) and [Playwright](https://playwright.dev) (browser tests).

The demo's Markdown component includes a copy of [marked](https://github.com/markedjs/marked).

See [Restricted and Offline Environments](Restricted-and-Offline-Environments.md) for what each package is for, how to install only what you need, and how to install without internet access.

Moonsault has been scanned with [sonarqube](https://www.sonarsource.com/products/sonarqube/), and should pass the scan locally without any problems.
