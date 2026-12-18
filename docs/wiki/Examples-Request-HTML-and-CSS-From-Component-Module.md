> This example is part of the demo. Create an app with `node create app NAME --demo` (or choose to include the demo in the menu or GUI) to get it.

The `TestRequest` component (`create/Demo/components/TestRequest`) is an example of using external HTML and CSS files to populate a web component.

The main difference with this approach is that the html and css imports are replaced with async functions that use `fetch()` to request the file contents. The `connectedCallback()` method is async, checks `response.ok` and `this.isConnected`, and guards with `buildComponent(...)` so moving the element doesn't set it up twice.

The build script supports having these files in the component directory, and will redeploy them automatically when changes are detected.

```
/* this is an example of requesting html and css for the component from an external, non-JS source */
const componentName = 'c-test-request';

import { buildComponent } from '../../../../lib/moonsault.js';

/**
 * Fetches the component's HTML from index.html.
 *
 * @returns {Promise<string>} The HTML.
 */
const html = async () => {
    const response = await fetch(`${moonsault.currentAppPath}components/TestRequest/index.html`);
    if (!response.ok) {
        throw new Error(`Unable to load TestRequest HTML (${response.status})`);
    }
    return response.text();
};

/**
 * Fetches the component's CSS from index.css.
 *
 * @returns {Promise<string>} The CSS.
 */
const css = async () => {
    const response = await fetch(`${moonsault.currentAppPath}components/TestRequest/index.css`);
    if (!response.ok) {
        throw new Error(`Unable to load TestRequest CSS (${response.status})`);
    }
    return response.text();
};

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    async connectedCallback() {
        if (this.dataset.moonsaultBuilt) {
            return;
        }
        try {
            const [markup, styles] = await Promise.all([html(), css()]);
            if (!this.isConnected) {
                return;
            }
            if (!buildComponent(markup, styles, this)) {
                return; // already built (it was moved in the page)
            }
            this.dataset.moonsaultBuilt = 'true';
            console.info('TestRequest Component Connected');
        } catch (err) {
            console.error(err);
        }
    }
});
```