# moonsault recipes

Common tasks, done the moonsault way. `examples/Todo/` uses all of these and is
the best example to copy from. Paths below are for code in
`components/Name/index.js` or `pages/Name/index.js`.

## A page with a route

```sh
node create page MyApp Orders     # pages/Orders, <p-orders>, route #/orders
```

Link to it with a normal link (`<a href="#/orders" data-localize="ordersLink">Orders</a>`)
or from code with `moonsault.navigate('#/orders')`.

## Using a component in a page

Import the component's module in the page's `html.js`, then use its tag:

```js
// pages/Orders/html.js
import '../../components/OrderList/index.js';

const html = `
<h1 data-localize="ordersTitle">Orders</h1>
<c-order-list data-status="open"></c-order-list>
`;
export default html;
```

Components used in the layout (header, footer) are imported in `app.js`.

## Passing data into a component

Use `data-*` attributes for simple values, and `observedAttributes` to react to
changes. Use `textContent`, never `innerHTML`, for data.

```js
customElements.define(componentName, class extends HTMLElement {
    static observedAttributes = ['data-title'];

    attributeChangedCallback() {
        this.render();
    }

    /**
     * Shows the title from data-title.
     */
    render() {
        const title = this.querySelector('.title');
        if (title) {               // not built yet: connectedCallback renders
            title.textContent = this.dataset.title;
        }
    }

    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.render();
    }
});
```

For larger data, give the component a public method (`setOrders(orders)`) and
call it: `moonsault.getComponent('c-order-list').setOrders(orders)`.

## Showing a list

Build the items with `document.createElement` and `replaceChildren`:

```js
/**
 * Shows the orders, or the empty message when there are none.
 *
 * @param {object[]} orders - The orders.
 */
render(orders) {
    this.querySelector('.orders').replaceChildren(...orders.map((order) => {
        const item = document.createElement('c-order-item');
        item.dataset.id = order.id;
        item.dataset.title = order.title;
        const li = document.createElement('li');
        li.append(item);
        return li;
    }));
    this.querySelector('.empty').hidden = orders.length > 0;
}
```

If you create elements that have `data-localize`, call `localize(element)` from
`../../../../lib/localize.js` on them.

## Forms and two-way binding

```js
import { bind } from '../../../../lib/bind.js';

#model = {};

connectedCallback() {
    if (!buildComponent(html, css, this)) {
        return;
    }
    const form = this.querySelector('form');
    // typing updates #model.title, and setting #model.title updates the field
    bind(this.#model, 'title', '', form.elements.title, (title) => {
        form.querySelector('button[type="submit"]').disabled = title.trim() === '';
    });
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        await orderStore.add(this.#model.title.trim());
        this.#model.title = '';
    });
}
```

A group of radio buttons is one property, holding the chosen one's `value`.
Pass all of them:

```js
bind(this.#model, 'plan', 'free', ...this.querySelectorAll('input[name="plan"]'));
```

Use the browser's own validation (`required`, `pattern`, `type="email"`) where
it fits.

## Data from the app's backend service

Keep requests in one small module that the components import (it's shared,
because a module is only loaded once). Tell other components about changes with
an event:

```js
// store.js (in the app's folder)

/**
 * Gives the address of the orders service.
 *
 * @param {string} [path=''] - What to add to it, e.g. `/3`.
 * @returns {string} The address.
 */
const url = (path = '') => `${moonsault.currentAppPath}api/orders${path}`;

/**
 * Sends a request to the orders service.
 *
 * @param {string} [path] - The path after /api/orders.
 * @param {object} [options] - Options for fetch.
 * @returns {Promise<*>} What the service sent, or null if nothing.
 * @throws {Error} If the service answers with an error.
 */
const request = async (path, options = {}) => {
    const response = await fetch(url(path), { headers: { 'Content-Type': 'application/json' }, ...options });
    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }
    return response.status === 204 ? null : response.json();
};

export const orderStore = {
    /**
     * Gets the orders.
     *
     * @returns {Promise<object[]>} All the orders.
     */
    list: () => request(),
    /**
     * Adds an order, and tells the other components (`orders-changed`).
     *
     * @param {string} title - What to order.
     * @returns {Promise<object>} The new order.
     */
    add: async (title) => {
        const order = await request('', { method: 'POST', body: JSON.stringify({ title }) });
        document.dispatchEvent(new CustomEvent('orders-changed', { detail: { order } }));
        return order;
    },
};
```

```js
// a component that shows the orders
#onOrdersChanged = () => this.refresh();

connectedCallback() {
    if (buildComponent(html, css, this)) {
        // one-time setup here
    }
    // added on every connect, and removed on disconnect
    document.addEventListener('orders-changed', this.#onOrdersChanged);
    this.refresh();
}

disconnectedCallback() {
    document.removeEventListener('orders-changed', this.#onOrdersChanged);
}
```

Show errors in the page (a `.error` element with `hidden` toggled), not only in
the console.

## A backend service

`api/services.js` and `api/services/*.js` (see api.md). They run only on the
development server: a deployed app needs the same endpoints from a real backend,
so tell the developer. Store data with
`fs.promises` in a JSON file in the app's data folder (the `dataDir` that
`start` receives), or with the organization's approved database client.
Validate request bodies; send `response.status(400).json({ message })` for bad
input. Restart the app's service after changing it (see
[Backend services](api.md#backend-services-apiservicesjs)).

Saving, the one way (`dataDir` is `src/apps/APP/data/`, which is never served
or built):

```js
const fs = require('fs');
const path = require('path');

/**
 * Registers the order routes. The orders are saved in data/orders.json.
 *
 * @param {object} app - The server's app, for registering routes.
 * @param {string} appName - The app's name.
 * @param {object} options
 * @param {string} options.dataDir - The app's data folder.
 */
const start = (app, appName, { dataDir }) => {
    const file = path.join(dataDir, 'orders.json');
    let orders = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];

    // a temporary file renamed over the old one: a crash never leaves half a file
    const save = async () => {
        await fs.promises.mkdir(dataDir, { recursive: true });
        await fs.promises.writeFile(`${file}.tmp`, JSON.stringify(orders, null, 2));
        await fs.promises.rename(`${file}.tmp`, file);
    };
    // ... routes that change `orders`, then `await save()`
};
```

Document each route right above it, so it shows in the API explorer at
`/api/docs/`, where you can try it:

```js
/**
 * Adds an order.
 *
 * @endpoint POST /api/orders
 * @body {string} title - What to order (1 to 80 characters).
 * @response 201 {order} The new order.
 * @response 400 {object} The title is missing or too long: { message }.
 */
app.post(`/apps/${appName}/api/orders`, async (request, response) => { /* ... */ });
```

`examples/Todo/api/services/todos.js`, `examples/Inventory/api/services/items.js`,
and `examples/Notes/api/services/notes.js` are complete services, documented
this way.

## Photos people choose

The server takes JSON up to 1 MB (see [File uploads](api.md#file-uploads)), and
phone photos are larger, so make the photo smaller in the browser and send it as
base64. Show the preview on a `<canvas>`: a strict Content Security Policy
blocks `blob:` and `data:` images, so `img.src = URL.createObjectURL(file)`
doesn't work.

```js
/**
 * Makes a photo small enough to send, and shows it.
 *
 * @param {File} file - The file chosen in an <input type="file" accept="image/*">.
 * @param {HTMLCanvasElement} canvas - Where to show it.
 * @returns {Promise<string>} The photo, a JPEG in base64.
 * @throws {Error} If the browser can't read the file as an image.
 */
const preparePhoto = async (file, canvas) => {
    const image = await createImageBitmap(file);
    let side = 1280; // the longest side, in pixels
    let jpeg;
    do {
        const scale = Math.min(1, side / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#fff'; // a JPEG has no transparency
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        jpeg = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.85); });
        side = Math.round(side * 0.75);
    } while (jpeg.size > 600000 && side > 100);
    image.close();
    return toBase64(jpeg); // in api.md, File uploads
};
```

The service checks it, saves it under a name of its own in `dataDir`, and sends
it back from a route, since `data/` is never served:

```js
const photo = Buffer.from(String(request.body.photo), 'base64');
if (photo.length < 4 || photo.readUIntBE(0, 3) !== 0xffd8ff) { // how every JPEG starts
    response.status(400).json({ message: 'photo must be a JPEG, in base64.' });
    return;
}
const name = `${crypto.randomUUID()}.jpg`; // never a name from the request
await fs.promises.mkdir(path.join(dataDir, 'photos'), { recursive: true });
await fs.promises.writeFile(path.join(dataDir, 'photos', name), photo);

// GET /api/items/:id/photo
response.type('image/jpeg').send(await fs.promises.readFile(path.join(dataDir, 'photos', item.photo)));
```

Put something that changes with the photo in its address
(`api/items/3/photo?v=NAME`), so a replaced photo isn't shown from the
browser's cache. `examples/EquipmentCheckout` has all of it: the `PhotoPicker`
component, and replacing and removing photos in `api/services/equipment.js`.

## URL parameters (detail pages, search, paging)

```js
// go to a detail page
moonsault.navigate('#/order', { id: order.id });

// in the detail page
/**
 * Shows the order in the URL's `id` parameter.
 */
load() {
    const id = moonsault.params.id;   // always a string, or undefined
    if (!id) {                        // #/order or #/order?id=
        this.showNotFound();
        return;
    }
    // fetch(`...api/orders/${encodeURIComponent(id)}`)
}

connectedCallback() {
    // the router calls load() when only the parameters change (#/order?id=1 -> ?id=2)
    this.setAttribute('data-on-hash-change', 'load');
    if (!buildComponent(html, css, this)) {
        return;
    }
    this.load();
}
```

Always check for a missing id, as above. Without it, the request goes to
`api/orders/`, which is the list's route (a trailing `/` is optional), and the
page gets a list where it expects one order.

Change one parameter and keep the others:
`moonsault.navigate(moonsault.currentRoute, { ...moonsault.params, page: '2' })`.

### Search as you type

Keep the search in the URL, so it can be bookmarked and Back returns to it. Wait
for a pause in typing, and use `{ replace: true }` so the pauses don't each
become a step in the history:

```js
#timer = null;
#searched = '';

/**
 * Shows the search in the URL (the router calls it when that changes).
 */
showSearch() {
    const { q = '' } = moonsault.params;
    if (q !== this.#searched) { // not from typing here: don't overwrite newer text
        this.#searched = q;
        this.querySelector('[name="q"]').value = q;
    }
}

connectedCallback() {
    this.setAttribute('data-on-hash-change', 'showSearch');
    if (buildComponent(html, css, this)) {
        const field = this.querySelector('[name="q"]');
        field.addEventListener('input', () => {
            clearTimeout(this.#timer);
            this.#timer = setTimeout(() => {
                this.#searched = field.value.trim();
                const { q, ...others } = moonsault.params;
                const params = this.#searched ? { ...others, q: this.#searched } : others;
                moonsault.navigate(moonsault.currentRoute, params, { replace: true });
            }, 250);
        });
    }
    this.showSearch();
}

disconnectedCallback() {
    clearTimeout(this.#timer); // another page was chosen while waiting
}
```

The list reads `moonsault.params.q` in its own `data-on-hash-change` method.
`examples/EquipmentCheckout` does this, with filters.

## Talking between components

- Child to parent: `this.dispatchEvent(new CustomEvent('order-selected', { bubbles: true, detail: { id } }))`;
  the parent listens with `this.addEventListener('order-selected', ...)`.
- Anything to anything: a store module with events on `document` (above).
- Calling a component: `moonsault.getComponent('c-cart').add(item)`.

## Dialogs

Ask, confirm, and tell with a `<dialog>`, not the browser's `alert()`,
`confirm()`, or `prompt()` (the checker warns, `native-dialog`). The browser's
dialogs ignore the site's theme and mode, can't be translated, stop the page,
and only offer OK and Cancel, which don't answer a question like "Delete this
item?". A `<dialog>` is a web standard, works under a strict Content Security
Policy, and is styled by the theme (`base.css`): its surface, border, corners,
shadow, and backdrop, in every theme and mode.

Put it in the component's `html.js`, with a `<form method="dialog">`: a
button in that form closes the dialog, and its `value` becomes the dialog's
`returnValue`. Name each button for what it does.

```js
// html.js
const html = `
<button type="button" class="danger delete" data-localize="deleteButton">Delete item</button>
<dialog class="confirm-delete" aria-labelledby="confirm-delete-title">
    <form method="dialog">
        <h2 id="confirm-delete-title" data-localize="confirmDelete">Delete this item?</h2>
        <p data-localize="confirmDeleteText">This can't be undone.</p>
        <div class="dialog-actions">
            <button value="cancel" data-localize="cancel" autofocus>Cancel</button>
            <button value="delete" class="danger" data-localize="deleteButton">Delete item</button>
        </div>
    </form>
</dialog>
`;
```

```js
// index.js, in the one-time setup of connectedCallback
const dialog = this.querySelector('dialog.confirm-delete');
this.querySelector('.delete').addEventListener('click', () => {
    dialog.returnValue = ''; // Escape closes it without a value
    dialog.showModal();
});
dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'delete') {
        this.#delete();
    }
});
```

```css
/* css.js: the theme styles the dialog itself; lay out its contents */
c-item .confirm-delete h2 {
    margin-top: 0;
    font-size: var(--m-font-size-lg);
}
c-item .confirm-delete .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--m-space-2);
}
```

- **The buttons:** the safe choice first, and `autofocus` on it when the
  other one destroys something; the main action last, with the role class
  that fits (`primary`, or `danger` for deleting). Escape always cancels.
- **Asking for a value** (instead of `prompt()`), or any dialog with fields,
  is done differently: see [Dialogs with fields](#dialogs-with-fields).
- **Telling** (instead of `alert()`): for a result the person doesn't have to
  acknowledge, show it in the page instead, such as a `<p class="alert success"
  role="status">` or an `alert danger` with `role="alert"`; use a dialog with
  one `OK` button only when they must read it before going on.
- **Text** is in `localization.js` with `data-localize`, like the rest of the
  page; data goes in with `textContent`.
- Examples: the EquipmentCheckout example's dialogs to check an item out and in,
  the Inventory example's Item page (deleting an item), the Notes
  example's NoteEditor, the demo's HelloWorld component, and the Components
  page of the Theme Gallery.

### Dialogs with fields

Use an ordinary `<form>`, not `method="dialog"`. In a `method="dialog"` form
every button submits, so an empty `required` field stops Cancel from closing the
dialog, Enter in a field presses the first button (Cancel), and the dialog
closes before you know whether saving worked.

```js
// html.js: Cancel is type="button", so Enter saves and Cancel always closes
const html = `
<dialog class="lend" aria-labelledby="lend-title">
    <form>
        <h2 id="lend-title" data-localize="lendTitle">Lend this item</h2>
        <label><span data-localize="person">Person</span> <input name="person" required maxlength="80"></label>
        <p class="alert danger" role="alert" hidden></p>
        <div class="dialog-actions">
            <button type="button" class="cancel" data-localize="cancel">Cancel</button>
            <button type="submit" data-localize="lendButton">Lend</button>
        </div>
    </form>
</dialog>
`;
```

```js
// index.js, in the one-time setup. Open it with form.reset() and dialog.showModal()
const dialog = this.querySelector('dialog.lend');
const form = dialog.querySelector('form');
const save = form.querySelector('[type="submit"]');
const message = form.querySelector('.alert');
form.querySelector('.cancel').addEventListener('click', () => dialog.close());
form.addEventListener('submit', async (event) => {
    event.preventDefault(); // only fired when the browser's validation passes
    save.disabled = true;   // not twice
    message.hidden = true;
    try {
        await orderStore.lend(form.elements.person.value.trim());
        dialog.close();     // only once it's saved: a refusal keeps what was typed
    } catch {
        message.textContent = moonsault.localization[moonsault.language].saveFailed;
        message.hidden = false;
    } finally {
        save.disabled = false;
    }
});
```

## Windows

Use moonsault's windows (`src/lib/windows.js`); don't write a window component.

```js
// index.js of the page
import '../../../../lib/windows.js';
import '../../components/OrderList/index.js';

connectedCallback() {
    if (!buildComponent(html, css, this)) {
        return;
    }
    const desktop = this.querySelector('m-desktop');
    this.querySelector('.open-orders').addEventListener('click', () => {
        desktop.open({ title: 'Orders', content: document.createElement('c-order-list') });
    });
}
```

```js
// html.js: the desktop needs a size, e.g. p-orders m-desktop { height: 70vh; } in css.js
const html = `
<button type="button" class="open-orders" data-localize="openOrders">Open orders</button>
<m-desktop></m-desktop>
<m-taskbar></m-taskbar>
`;
```

To ask before closing (unsaved changes), listen for `m-window-close` on the
window and call `event.preventDefault()`.

## Messages between apps in a desktop

Apps in a desktop's windows talk with `desktop` from `src/lib/messages.js`; don't
use `postMessage`, `BroadcastChannel`, or `localStorage` events directly.

```js
import { desktop } from '../../../../lib/messages.js';

#stop = [];

connectedCallback() {
    if (buildComponent(html, css, this)) {
        // the first time only: its own elements keep their listeners when moved
        this.querySelector('.orders').addEventListener('click', (event) => {
            const id = event.target.closest('[data-id]')?.dataset.id;
            if (id) {
                desktop.publish('orders:selected', { id });
            }
        });
    }
    // every connect, also after a move: disconnectedCallback stops it
    this.#stop = [
        desktop.subscribe('orders:selected', (data) => this.show(String(data?.id ?? ''))),
    ];
}

disconnectedCallback() {
    this.#stop.forEach((stop) => stop());
}
```

## Text and languages

Every word the user sees goes in `localization.js`, in every language:

```js
const localization = {
    en: { ordersTitle: 'Orders', save: 'Save' },
    es: { ordersTitle: 'Pedidos', save: 'Guardar' }
};
export { localization };
```

Use `data-localize="ordersTitle"` in templates. Switch languages with
`moonsault.setLanguage('es')`.

`data-localize` replaces **everything** inside its element, so give the text an
element of its own (the checker warns, `localize-text`):

```html
<!-- the input would be removed: <label data-localize="name">Name <input></label> -->
<label><span data-localize="name">Name</span> <input name="name"></label>
```

It only sets text. Set attributes (`placeholder`, `title`, `alt`,
`aria-label`), and text put together in code, from
`moonsault.localization[moonsault.language]`, and again when the language
changes:

```js
#translate = () => {
    const text = moonsault.localization[moonsault.language];
    this.querySelector('input[type="search"]').placeholder = text.searchPlaceholder;
    this.querySelector('nav').setAttribute('aria-label', text.navLabel);
};

connectedCallback() {
    buildComponent(html, css, this);
    this.#translate();
    document.addEventListener('moonsault:languagechange', this.#translate);
}

disconnectedCallback() {
    document.removeEventListener('moonsault:languagechange', this.#translate);
}
```

### A language picker

List the languages in `config.js` (the keys of `localization.js`), and remember
the choice in `localStorage`:

```js
// config.js
languageStorageKey: 'my-app-language',
languages: { en: 'English', es: 'Español' },
```

```js
// app.js, before setupApp
const savedLanguage = localStorage.getItem(config.languageStorageKey);
if (savedLanguage) {
    moonsault.language = savedLanguage;
}
```

```js
// components/LanguagePicker/index.js, in the one-time setup; html.js has
// <label><span data-localize="languageLabel">Language</span> <select></select></label>
const select = this.querySelector('select');
select.append(...Object.entries(moonsault.config.languages).map(([code, name]) => new Option(name, code)));
select.value = moonsault.language;
select.addEventListener('change', () => {
    localStorage.setItem(moonsault.config.languageStorageKey, moonsault.setLanguage(select.value));
});
```

If the app sets `document.title` in each language, do it on
`moonsault:languagechange` too.

## Images, fonts, and other files

Files go in the app's `assets/`. Never load them from another server. An app has
two addresses: its own (`/apps/MyApp/`), and the site's (`/`) when it's the
default app. A path like `assets/images/plan.png` in a template only works at
the first one, so start it with `moonsault.currentAppPath`, which is right at
both (the checker warns, `asset-path`):

```js
// html.js
const html = `
<img src="${moonsault.currentAppPath}assets/images/plan.png" alt="">
`;
```

```js
// css.js: the same, since component CSS has no address of its own
const css = `
c-plan {
    background-image: url("${moonsault.currentAppPath}assets/images/grid.svg");
}
`;
```

```css
/* assets/css/app.css is a file, so its paths are relative to it. Fonts go here. */
@font-face {
    font-family: "Plex";
    src: url("../fonts/plex.woff2") format("woff2");
}
```

It's the same from code: `image.src` and `fetch` take
`` `${moonsault.currentAppPath}...` ``. In the app's own `index.html`, relative
paths are fine.

## Styling

- The site's theme already styles text, links, buttons, form fields, tables,
  and dialogs, in light and dark mode (see [The theme](api.md#the-theme)).
  Write CSS for layout, and use the theme's custom properties for colours,
  spacing, and corners rather than your own values:

  ```js
  const css = `
  c-order-summary {
      display: block;
      padding: var(--m-space-4);
      border: 1px solid var(--m-border);
      border-radius: var(--m-radius-lg);
      background: var(--m-surface);
  }
  c-order-summary .total {
      color: var(--m-text-muted);
  }
  `;
  ```

- Mark buttons by role: `<button class="primary">` for the main action,
  `class="danger"` for deleting, `class="quiet"` for toolbars.
- Use the theme's `panel`, `alert` (`success`, `warning`, `danger`), and
  `badge` (`accent`, `teal`, `violet`, `success`, `warning`, `danger`)
  classes instead of writing your own.
- To give an app its own look, set the theme's custom properties in
  `assets/css/app.css` (`:root { --m-accent: #0a8f6a; }`). Styles of your own
  there or in a component always win over the theme's element styles.
- Add `<m-theme-switch></m-theme-switch>` (the site's themes, and Light, Dark,
  System) to the app's header if it has one; the starter app's header already
  does.
- Don't assume one look: the site may use any theme, compact or roomy, in
  either mode. Use the properties for sizes too (`--m-space-*`,
  `--m-control-height`, `--m-radius`), and test the app in a few themes.
  A new theme for the whole site is the `moonsault-theme` skill's job.
- App-wide layout goes in `assets/css/app.css`.
- A component's styles go in its `css.js`, with selectors that start with the
  component's tag (`c-order-list .total { ... }`).
- Fonts and images go in `assets/`: see
  [Images, fonts, and other files](#images-fonts-and-other-files).
- To change styles from code, toggle classes (`element.classList.toggle('open')`)
  or set `element.style.property`; don't write `style=""` attributes.

## An app's icon

Every app should have its own icon: the browser tab, `/apps/`, and the
desktop's launcher and title bars show it. New apps start with the starter's
generic `favicon.png`. Unless the developer supplied an icon, draw one as a
small SVG file in the app's folder:

```html
<!-- index.html, in <head>, instead of the two favicon.png links -->
<link rel="icon" href="favicon.svg">
```

```svg
<!-- favicon.svg: a stack of boxes, for an inventory app -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect x="3" y="33" width="28" height="27" rx="3" fill="#c98b4a"/>
    <rect x="33" y="33" width="28" height="27" rx="3" fill="#b37738"/>
    <rect x="18" y="4" width="28" height="27" rx="3" fill="#dba264"/>
    <path d="M13 33h8v10h-8zM43 33h8v10h-8zM28 4h8v10h-8z" fill="#f3dcb7"/>
</svg>
```

Then delete `favicon.png`. Guidelines:

- **One simple object** that says what the app is for (a page for notes, boxes
  for inventory, a calendar for scheduling), not the app's name in letters.
- `viewBox="0 0 64 64"`, filling most of the square, with flat shapes and
  bold lines: it's shown at 16 to 24 pixels, where detail disappears.
- **Readable on light and dark backgrounds** (the theme has both): use solid
  colours of medium brightness, not white or near-black alone, and no
  transparency that depends on what's behind it. Colours of its own are fine;
  the theme's (`#40a0f2` blue, `#2bb3ae` teal, `#b978ee` violet) fit in.
- Self-contained: no text, fonts, images, scripts, `style` attributes, or links
  to other files (an icon is a file like any other under a strict policy).
- Look at it small before finishing: compare it with the other apps' icons in
  `/apps/` or the desktop's launcher.

Until it has one, `node create check` warns about it (`app-icon`). The
examples (`Todo`, `Notes`, `Inventory`, `EquipmentCheckout`, `ThemeGallery`) and new desktops
each have their own.

## Third-party libraries

Use the browser when it can do the job. When the developer wants a library
(Cesium, a chart library, ...), copy it in; never install it or load it from a
CDN. Full guide: `docs/wiki/Using-Third-Party-Libraries.md`.

1. **Copy** the library's ready-built distribution (an ES module build, or a
   script that sets a global) into `assets/lib/NAME/`, with its license.
   `npm pack NAME@VERSION` downloads a package without installing it. Code that
   needs a bundler won't work.
2. **List** it in `assets/lib/libraries.json`:
   `"NAME": { "version": "...", "license": "...", "source": "...", "changes": "..." }`.
   `changes` records any edit you made to its files.
3. **Load** it:
   - ES module: `import { X } from '../../assets/lib/NAME/file.js';` (from a
     component). Load a large one only where it's used:
     `const lib = await import('../../assets/lib/NAME/file.js');`.
   - Classic script (sets a global): add a `<script>` element from code, once
     (cache the promise), with
     `src = new URL('../../assets/lib/NAME/file.js', import.meta.url).href`;
     resolve with `window.Global` on `load`.
   - CSS: add a `<link rel="stylesheet">` from the component, once, before
     creating the library's elements.
   - Not in the app's `index.html`: when the app is the site's default app,
     the site's own `index.html` is used, so tags added there are missing.
   - Imports by package name inside the library (`from 'three'`) can't load
     without a bundler, and import maps are inline scripts (blocked). Use its
     single-file build, or change them to relative paths and note it in `changes`.
4. **Wrap it in a component** and clean up, unless the component was only moved:

```js
/**
 * Loads the library the first time it's needed.
 *
 * @returns {Promise<object>} The library's module.
 */
const loadLibrary = () => import('../../assets/lib/NAME/file.js');

async connectedCallback() {
    buildComponent(html, css, this); // nothing to set up once: the viewer is made below, and freed in disconnectedCallback
    if (this.viewer) {
        return; // moved in the page: still there
    }
    const lib = await loadLibrary();
    if (!this.isConnected || this.viewer) {
        return; // removed while loading
    }
    this.viewer = new lib.Viewer(this.querySelector('.viewer'));
}

disconnectedCallback() {
    queueMicrotask(() => {
        if (!this.isConnected && this.viewer) {
            this.viewer.destroy(); // frees WebGL contexts, workers, listeners
            this.viewer = null;
        }
    });
}
```

5. **Check the policy and the network.** Run with the deployed policy
   (`CSP="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'" npm run start:nobuild`)
   and read the console: WebAssembly needs `'wasm-unsafe-eval'`; `'unsafe-eval'`
   weakens the policy, so tell the developer rather than adding it. Look for
   requests to other servers (default tiles, terrain, search, fonts) and point
   them at files in the app or addresses in `config.js`. Tell the developer which
   policy the app needs.
6. `node create check APP` checks the list and the library's imports.

Cesium: use the ES module build (`Build/Cesium` → `assets/lib/cesium/`) with
`CesiumWidget`, not the full `Viewer` (its toolbar needs `'unsafe-eval'`), after
the one-line change in the wiki guide. A small single-file module used by one
component can also sit next to it as `name.esm.js` (like the demo's Markdown
component). Sanitize any HTML a library produces (see
`components/Markdown/sanitize.js` in an app with the demo).

## Filtering and paging a list

Keep search text and page numbers in URL parameters (`moonsault.params`) so
links, reloads, and the Back button keep working, and use `data-on-hash-change`
so only the list updates in place:

```js
// html.js: <div data-on-hash-change="render">...</div>
const PAGE_SIZE = 20;

/**
 * Renders the filtered, paged slice of items for the current URL parameters.
 */
render() {
    const query = (moonsault.params.q || '').trim().toLowerCase();
    const filtered = this.items.filter((item) => item.name.toLowerCase().includes(query));
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const page = Math.min(pageCount, Math.max(1, Number(moonsault.params.page) || 1));
    const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    this.showItems(slice, { page, pageCount });
}

// When the user types in the search box or clicks Next/Previous:
onFilterChange(q) {
    moonsault.navigate('#/items', q ? { q, page: 1 } : {});
}
```

## Downloading data (CSV or JSON)

Export data in the browser with `Blob` and `URL.createObjectURL` — no server
round-trip or external URL is needed, and it works under a strict Content
Security Policy:

```js
/**
 * Triggers a local file download from text data.
 *
 * @param {string} filename - Suggested file name (e.g. `export.csv`).
 * @param {string} text - File contents.
 * @param {string} [type='text/plain;charset=utf-8'] - MIME type.
 */
const downloadText = (filename, text, type = 'text/plain;charset=utf-8') => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
```
