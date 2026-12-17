moonsault has two kinds of tests: unit tests, which need nothing from npm, and browser tests, which use [Playwright](https://playwright.dev).

## Unit Tests

```
npm test
```

These use Node.js's built-in test runner and are in `tests/unit`. They cover the logic that runs the same in Node.js and the browser, and that's easy to get wrong:

- URL parameters surviving encoding (`router.test.mjs`)
- where apps are loaded from, including sub directories and `file://` (`app-path.test.mjs`)
- translations and language fallback (`localize.test.mjs`)
- data binding (`bind.test.mjs`)
- moonsault create's name checks and `routes.js` editing (`create.test.mjs`)
- keeping backend service code away from the browser (`service-source.test.mjs`)
- the app checker: the shipped apps pass, and typical mistakes are caught (`check.test.mjs`)
- the accessibility test's colours: contrast, see-through layers, and gradients (`accessibility.test.mjs`)
- the AI instructions and docs staying in step with the code (`guidance.test.mjs`)
- reading documentation comments, the API explorer's endpoints, and the API reference in `docs/wiki/api` matching the source (`doc-comments.test.mjs`; if it fails after you change a comment in the framework, run `npm run docs`)

## Browser Tests

```
npx playwright install chromium firefox   # once, to download the browsers
npm run test:browser
```

Most of moonsault runs in the browser, so these tests start the development server (with no build, and with a strict Content Security Policy) and use a few apps in real browsers. The repository has no apps of its own, so `tests/browser/test-site.mjs` makes a temporary copy of moonsault, creates TestApp in it with `node create app TestApp --demo --default`, and copies in examples (Todo, Notes, EquipmentCheckout, and ThemeGallery), with one more app in an `APP_SOURCES` folder to install. The copy is removed when the tests finish. They check routing, URL parameters, backend services, two-way binding, languages, page transitions, and that there are no errors or policy violations. The tests are in `tests/browser/smoke.spec.mjs`.

By default they run in Chromium and Firefox. Settings:

| Environment variable | Example | What it does |
| --- | --- | --- |
| `BROWSERS` | `chromium,firefox,webkit` | Which browsers to test. WebKit is Safari's engine; install it with `npx playwright install webkit`. On Linux it needs some system libraries (`npx playwright install-deps webkit` on Ubuntu and Debian). |
| `BROWSER_CHANNEL` | `chrome` or `msedge` | Use the Chrome or Edge installed on the computer for the Chromium tests, instead of Playwright's download. |
| `TEST_PORT` | `8181` | The port for the test server. |

For example: `BROWSER_CHANNEL=msedge BROWSERS=chromium npm run test:browser`.

Without internet access, either use `BROWSER_CHANNEL` with an installed browser, or download the browsers on a connected machine with `PLAYWRIGHT_BROWSERS_PATH=./browsers npx playwright install chromium firefox`, copy the `browsers` folder across, and set `PLAYWRIGHT_BROWSERS_PATH` to it when running the tests.

TestApp is made the same way you'd make an app, so these tests also check that a new app works under a strict policy.

## Adding Tests

Add a test when it protects something that would be easy to break and hard to notice: security checks, edge cases in parsing, or behaviour other code depends on. Tests that repeat what the code obviously does make changes slower without making them safer.
