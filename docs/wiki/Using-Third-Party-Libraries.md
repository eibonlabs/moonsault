moonsault itself has no dependencies, but your apps can use third-party libraries: Cesium for 3D globes, a charting library, a PDF viewer, and so on. They're **copied into the app**, not installed from npm when the app runs or loaded from a CDN, so the app still works offline, the library goes through your organization's review once, and it works under a strict Content Security Policy.

## Before Adding a Library

- **Can the browser already do it?** `fetch`, `Intl` (dates, numbers), `<dialog>`, `<canvas>`, and CSS cover a lot.
- **Is it approved** for your organization?
- **Does it run without a build?** You need an ES module build, or a "classic" script that sets a global (like `window.Cesium`). Source code that has to go through a bundler won't work.
- **Does it load anything from the internet by default?** Map libraries often use online tile servers; some libraries load fonts or report usage.
- **What does it need from the Content Security Policy?** See [below](#content-security-policy).

## Where Libraries Go

Each library goes in its own folder in the app's `assets/lib`, as it came from its distribution (including its license), and is listed in `assets/lib/libraries.json`:

```
src/apps/MyApp/assets/lib/
  libraries.json      <- lists every library in this folder
  cesium/             <- one folder per library
```

```
{
    "cesium": {
        "version": "1.148.1",
        "license": "Apache-2.0 (assets/lib/cesium/LICENSE.md)",
        "source": "npm package cesium, the Build/Cesium folder",
        "changes": "index.js: Knockout's global lookup uses globalThis instead of eval(\"this\")"
    }
}
```

`version`, `license`, and `source` are required; `changes` lists anything you changed in the library's files, so whoever updates it knows what to do again. New apps start with an empty list (`{}`). `node create check` warns about libraries that aren't listed, and `node create list MyApp` shows them, so a reviewer can see what's in each app.

**Getting the files without installing anything:** on a machine with access to npm (or your organization's npm mirror), `npm pack NAME@VERSION` downloads a package as a `.tgz` file without installing it. Unpack it (`tar -xzf NAME-VERSION.tgz`) and copy the folder the library's documentation says to use (often `dist` or `build`). Don't add apps' libraries to moonsault's `package.json`: moonsault doesn't need them, and it would make updating moonsault harder.

The build copies libraries into `public/` like the rest of the app (files that haven't changed aren't copied again), and `node create check` doesn't check their code against the moonsault rules, only that the app's imports of them work.

## Loading a Library

### ES Modules

Import them with a relative path, like the app's own files. From a component:

```
import { Chart } from '../../assets/lib/chart/chart.esm.js';
```

A large library that only one page uses can be loaded when it's needed, with `import()`, so the rest of the app doesn't wait for it:

```
const loadCesium = () => import('../../assets/lib/cesium/index.js');
...
const Cesium = await loadCesium();
```

The build adds `<link rel="modulepreload">` tags for modules the app imports with `import ... from`, so they download straight away, but not for `import()`.

**Imports by package name.** Some libraries import others by their npm name (three.js's add-ons have `import { Vector3 } from 'three'`). Browsers can't load those: they need a bundler, or an import map, which is an inline `<script>` that a strict policy blocks. Use the library's single-file ES module build if it has one; otherwise change those imports to relative paths (`from '../../three.module.js'`) and note it under `changes`. `node create check` reports package names in the libraries an app imports.

Load libraries' scripts and stylesheets **from code**, as below, not with tags in the app's `index.html`: when an app is the site's default app, it's started from the site's own `index.html`, so anything added to the app's `index.html` isn't there.

### Classic Scripts

A library that only comes as a script that sets a global is loaded by adding a `<script>` element from code, once, and used through that global. A strict policy allows this, because the file comes from your own server:

```
// loads the library once, however many components ask for it
let loading;
const loadSomeLibrary = () => loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('../../assets/lib/some-library/some-library.min.js', import.meta.url).href;
    script.addEventListener('load', () => resolve(window.SomeLibrary));
    script.addEventListener('error', () => reject(new Error(`Couldn't load ${script.src}`)));
    document.head.appendChild(script);
});

const SomeLibrary = await loadSomeLibrary();
```

If the library reads settings from a global variable when it loads, set it in the same function, before adding the script.

### Stylesheets

Add a library's CSS from the component that uses it, before creating the library's elements:

```
// adds a stylesheet to the page once, and waits for it
const addStylesheet = (href) => new Promise((resolve) => {
    if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) {
        resolve();
        return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.appendChild(link);
});

await addStylesheet(new URL('../../assets/lib/some-library/some-library.css', import.meta.url).href);
```

The site's [theme](Theme.md) styles elements like `button` and `select` with `:where()`, which keeps those rules weaker than any class, so a library's own styles win. The theme's styles still reach a library's elements that the library doesn't style itself; if they don't suit it, reset them in your CSS under the library's own element or class.

## Content Security Policy

Try the app under the exact policy your web server will send:

```
CSP="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'" npm run start:nobuild
```

Blocked things show up as errors in the browser console. What libraries commonly need:

| The console says | Why | What to do |
| --- | --- | --- |
| `'wasm-unsafe-eval'` | The library uses WebAssembly | Add `'wasm-unsafe-eval'` to `script-src`. It allows compiling WebAssembly, nothing else. |
| `'unsafe-eval'` | The library runs strings as code (`eval`, `new Function`) | Look for a setting or a part of the library that avoids it, or a small change (see the Cesium example below). `'unsafe-eval'` weakens the policy, so it's a decision for whoever owns it. |
| `style-src-attr` or `style-src-elem` | The library sets `style=""` attributes or adds `<style>` elements | Often only cosmetic: check what looks wrong. `style-src 'self' 'unsafe-inline'` allows them. |
| `img-src` with `data:` | The library uses images written into its code | `img-src 'self' data:` |
| `worker-src` with `blob:` | The library starts web workers from generated code | `worker-src 'self' blob:` |

Write down the policy each app needs in its `index.html` with `<meta name="moonsault-csp" content="...">` (shown when people install the app; see [Installing an Application](Installing-an-Application.md#sharing-an-app)) and in its README for whoever runs your web server.

## Nothing From the Internet

Libraries often use online services by default: map tiles, terrain, search, fonts. Open the browser's network tools and look for requests to other servers, then configure the library to use files in the app or your organization's own servers. Put those servers' addresses in `config.js`.

## Wrapping a Library in a Component

Most libraries draw into an element you give them, and have a way to clean up (`destroy()`, `remove()`, `dispose()`). Clean up when the component is removed, or the library keeps running in the background. For libraries that use WebGL (3D, maps) this matters even more: browsers limit how many WebGL contexts a page can have (Chrome allows 16), and start breaking the oldest ones.

moonsault components can also be **moved** in the page, which disconnects and connects them again straight away. Clean up only if the component is still disconnected a moment later:

```
async connectedCallback() {
    buildComponent(html, css, this);
    if (this.viewer) {
        return; // moved in the page: the library is still there
    }
    const Library = await loadLibrary();
    if (!this.isConnected || this.viewer) {
        return; // removed (or connected again) while the library was loading
    }
    this.viewer = new Library.Viewer(this.querySelector('.viewer'));
}

disconnectedCallback() {
    queueMicrotask(() => {
        if (!this.isConnected && this.viewer) {
            this.viewer.destroy();
            this.viewer = null;
        }
    });
}
```

## Example: Cesium

[Cesium](https://cesium.com/platform/cesiumjs/) draws 3D globes and maps with WebGL. These steps were tested with Cesium 1.148.1, in Chromium and Firefox, under `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'`, with no requests outside the app.

**1. Copy it into the app.** Get the package with `npm pack cesium@1.148.1` and unpack it. Copy the contents of `package/Build/Cesium/` to `assets/lib/cesium/`, and `package/LICENSE.md` with them. It's 23 MB (images, workers, and WebAssembly as well as code); the ES module, `index.js`, is 3.4 MB, or 1.3 MB compressed.

**2. Make one change, so it loads without `'unsafe-eval'`.** Cesium includes Knockout, which finds the global object with `this||(0,eval)("this")`. In a module `this` is undefined, so it falls back to `eval`, and a policy without `'unsafe-eval'` stops Cesium from loading at all. In `assets/lib/cesium/index.js`, replace that text (it's there once) with `this||globalThis`, which gives the same object.

**3. List it** in `assets/lib/libraries.json` (the example [above](#where-libraries-go)), including that change.

**4. Show it in a component.** Make one with `node create component MyApp Globe`, and give it an element to draw in (`html.js`: `<div class="viewer"></div>`) and a size (`css.js`: `c-globe { display: block; height: 480px; }` and `c-globe .viewer { width: 100%; height: 100%; }`). Its `index.js` loads Cesium and its stylesheet (`Widgets/widgets.css`, which sizes the globe) the first time a globe is shown:

```
const componentName = 'c-globe';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

/**
 * Adds a stylesheet to the page once, and waits for it.
 *
 * @param {string} href - The stylesheet URL.
 * @returns {Promise<void>}
 */
const addStylesheet = (href) => new Promise((resolve) => {
    if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) {
        resolve();
        return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.appendChild(link);
});

/**
 * Loads Cesium and its widget stylesheet the first time a globe is shown.
 *
 * @returns {Promise<object>} The Cesium module.
 */
const loadCesium = async () => {
    const Cesium = await import('../../assets/lib/cesium/index.js');
    await addStylesheet(Cesium.buildModuleUrl('Widgets/widgets.css'));
    return Cesium;
};

customElements.define(componentName, class extends HTMLElement {
    async connectedCallback() {
        buildComponent(html, css, this);
        if (this.viewer) {
            return; // moved in the page: the globe is still there
        }
        const Cesium = await loadCesium();
        if (!this.isConnected || this.viewer) {
            return; // removed (or connected again) while Cesium was loading
        }
        this.viewer = new Cesium.CesiumWidget(this.querySelector('.viewer'), {
            // imagery that comes with Cesium, so nothing is loaded from the internet
            baseLayer: Cesium.ImageryLayer.fromProviderAsync(
                Cesium.TileMapServiceImageryProvider.fromUrl(Cesium.buildModuleUrl('Assets/Textures/NaturalEarthII'))),
        });
    }

    disconnectedCallback() {
        // free the globe (and its WebGL context) unless the component was only moved
        queueMicrotask(() => {
            if (!this.isConnected && this.viewer) {
                this.viewer.destroy();
                this.viewer = null;
            }
        });
    }
});
```

Cesium finds its workers and assets next to `index.js` by itself; there's nothing to set.

**5. The policy** needs `'wasm-unsafe-eval'`, because Cesium compiles WebAssembly as soon as it loads:

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'
```

The console still reports three blocked inline styles: a feature test, the styles of the credits dialog, and the alignment of the Cesium ion logo. The globe works; the credits dialog (opened from "Data attribution") is unstyled. To style it, copy its CSS from Cesium's source (`CreditDisplay.js`) into the component's `css.js`.

**6. Real data.** Cesium ion, Cesium's online service, provides its default imagery, terrain, and place search. `CesiumWidget` with the imagery above doesn't use it. For your own data, use providers that read from your organization's servers (for example `WebMapServiceImageryProvider`), with the addresses in `config.js`.

**The full `Viewer`** (toolbar, timeline, animation dial, info box) uses Knockout bindings, which are compiled with `new Function`, so it needs `'unsafe-eval'`. In testing it also needed `style-src 'self' 'unsafe-inline'` and `img-src 'self' data:` to look right, and `baseLayerPicker: false` and `geocoder: false`, which use Cesium ion. Under a strict policy, use `CesiumWidget` and build the controls you need as moonsault components.

**A complete example:** `examples/CesiumC2Example` is a command-and-control app built this way: a full-window `CesiumWidget` with tracks drawn as billboards (from canvases, which a strict policy allows), labels, trails, and areas of interest, and moonsault windows over it as panels. It copies only the parts of `Build/Cesium` that an ES module app uses (`index.js`, `Assets`, `ThirdParty`, `Widgets`, `Workers`, 13 MB), and it checks whether the policy allows WebAssembly before loading Cesium, so it can say why the globe is missing instead of failing quietly.

**Updating Cesium:** copy the new version's files over the old ones, make the change in step 2 again (check that the text is still there), update `libraries.json`, and try it under your policy.
