moonsault is built to work on networks that are isolated from the internet, where every package has to be reviewed before it is brought in, and where pages run under a strict Content Security Policy.

## The Short Version

- **The framework has no dependencies.** It's plain JavaScript modules that run in the browser. Your apps need nothing from npm.
- **No build is required.** `npm run start:nobuild` gives you the full development setup (create tool, backend services, live editing) straight from `src/`. The build that makes `public/` for deployment is a few files of moonsault's own code.
- **No packages are required.** The development server, the build, and moonsault create use only Node.js. Everything in `package.json` is only used to work on moonsault itself (linting and browser tests). The API reference (`npm run docs`) and the API explorer for backend services (`/api/docs/`) are moonsault's own code too.
- **Nothing connects to the internet.** There are no CDNs, web fonts, or analytics.
- **Apps can run under `Content-Security-Policy: default-src 'self'`** (no inline scripts or styles). `node create check` finds anything in an app that a policy would block.

## What Each Package Is For

| Package | Type | What it's for | Without it |
| --- | --- | --- | --- |
| eslint, @eslint/js, globals | dev | `npm run lint` | Not needed to build apps |
| @playwright/test | dev | `npm run test:browser` (browser tests); its browsers are downloaded separately | `npm test` (unit tests) needs nothing; see [Testing](Testing.md) for using installed browsers |

The [Markdown component](Examples-Markdown-Component.md) includes a copy of [marked](https://github.com/markedjs/marked) in the demo, so it isn't installed from npm.

## Installing

### Smallest Install (Nothing)

moonsault needs no packages, so you can skip `npm install` entirely and run:

```
npm run start:nobuild
```

`npm run start`, `npm run build:once`, `node create`, and `npm test` also work without installing anything.

### Everything

```
npm install
npm run start
```

### Without Internet Access

npm needs the packages from somewhere. Common options:

- **Bring `node_modules` across.** Run `npm ci` (with the options you want) on a connected machine with the same operating system and CPU type, then copy the whole project folder, including `node_modules`.
- **Bring the npm cache across.** On a connected machine, run `npm ci --cache ./npm-cache`. Copy the project and the `npm-cache` folder, then run `npm ci --offline --cache ./npm-cache` on the isolated machine.
- **Use your organization's npm mirror** (for example Artifactory or Nexus) by setting the registry in `.npmrc`.

`package-lock.json` lists the exact version and integrity hash of every package, so the review can use it as the list of what's being brought in.

**Install scripts aren't needed.** You can install with `--ignore-scripts`. None of the packages contain programs built for a particular operating system, so `node_modules` can be copied between machines.

## Node.js Version

The development tools and tests need **Node.js 20.19 or newer** (22 or newer is recommended). The apps themselves don't use Node.js at all.

## Content Security Policy

A strict policy such as `default-src 'self'` blocks inline `<script>` and `<style>` elements and `style=""` attributes. moonsault apps can run under it:

1. **Component CSS is added with [constructable stylesheets](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleSheet/CSSStyleSheet)**, which a policy doesn't block. There's nothing to set up.
2. **Don't use `style=""` attributes in templates.** Put the CSS in the component's `css.js` instead. Setting `element.style.color = ...` from JavaScript is fine.
3. **Don't use inline `<script>` elements or `onclick=""` attributes.** Add event listeners in the component's `index.js`.

Try your app under your site's policy while you develop:

```
CSP=strict npm run start:nobuild
```

`CSP=strict` sends `Content-Security-Policy: default-src 'self'`. You can also give the whole policy, e.g. `CSP="default-src 'self'; img-src 'self' data:"`. Violations show up as errors in the browser console. The moonsault create tool is a development tool and doesn't get the header; everything else does, including the wiki and the API explorer.

**The cascade:** constructable stylesheets come after the page's own stylesheets, so when a component's CSS and your app's `app.css` have rules with equally specific selectors, the component's rule wins. Rules with more specific selectors win either way.

Run `node create check APP` to find inline scripts, styles, and event handlers before they reach the browser.

**Third-party libraries** sometimes need more than `default-src 'self'` (WebAssembly, for example). [Using Third-Party Libraries](Using-Third-Party-Libraries.md#content-security-policy) lists the common needs, and how to try your app under the exact policy your web server sends.

## Browser Support

moonsault uses standard features of current browsers: custom elements, ES modules, and private class fields. Component styles use constructable stylesheets (Chrome and Edge 73+, Firefox 101+, Safari 16.4+). In older browsers they fall back to `<style>` elements, which a strict policy blocks.

## No Outside Connections

Nothing in moonsault, the template, or the development tools requests anything from the internet:

- Fonts and libraries are in each app's `assets` folder.
- The API explorer (`/api/docs/`) is served by the development server from its own files.
- The wiki, with the API reference, can be read offline at `http://localhost:8080/wiki/` while the development server is running (or from any web server that serves `docs/wiki`).

Links in the wiki to outside sites (MDN, GitHub, and so on) are for reading more, and nothing depends on them.
