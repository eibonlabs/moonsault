/* this is an example of requesting html and css for the component from an external, non-JS source */
const componentName = 'c-test-request';

import { buildComponent } from '../../../../lib/moonsault.js';

/**
 * Fetches the component's HTML from index.html.
 *
 * @returns {Promise<string>} The HTML.
 */
const html = async () => {
    return await fetch(`${moonsault.currentAppPath}components/TestRequest/index.html`).then((response) => {
        return response.text()
    });
};

/**
 * Fetches the component's CSS from index.css.
 *
 * @returns {Promise<string>} The CSS.
 */
const css = async () => {
    return await fetch(`${moonsault.currentAppPath}components/TestRequest/index.css`).then((response) => {
        return response.text()
    });
};

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    async connectedCallback() {
        if (!buildComponent(await html(), await css(), this)) {
            return; // already built (it was moved in the page)
        }
        console.info('TestRequest Component Connected');
    }
});