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