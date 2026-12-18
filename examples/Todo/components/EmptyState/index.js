/* this component requests its html and css from index.html and index.css, instead of html.js and css.js */
const componentName = 'c-empty-state';

import { buildComponent } from '../../../../lib/moonsault.js';

/**
 * Fetches one of the component's files.
 *
 * @param {string} file - The file's name in the component's folder, e.g. "index.html".
 * @returns {Promise<string>} The file's text.
 */
const load = async (file) => {
    const response = await fetch(`${moonsault.currentAppPath}components/EmptyState/${file}`);
    if (!response.ok) {
        throw new Error(`Unable to load EmptyState/${file} (${response.status})`);
    }
    return response.text();
};

// fetched once and shared by every instance
const files = Promise.all([load('index.html'), load('index.css')]);

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    async connectedCallback() {
        try {
            const [html, css] = await files;
            if (!this.isConnected) {
                return;
            }
            if (!buildComponent(html, css, this)) {
                return; // already built (it was moved in the page)
            }
            console.info('EmptyState Component Connected');
        } catch (err) {
            console.error(err);
        }
    }
});
