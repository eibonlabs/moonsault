const componentName = 'c-markdown';

import { buildComponent } from '../../../../lib/moonsault.js';
import { marked } from '../../assets/lib/marked/marked.esm.js';
import { sanitize } from './sanitize.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    /**
     * Loads a Markdown file, converts it to HTML, sanitizes it, and shows it
     * in place of the component's content.
     *
     * @param {string} src - The file's URL.
     * @returns {Promise<void>} Rejects if the file can't be loaded.
     */
    async getMarkdownFile(src) {
        const response = await fetch(src);
        if (!response.ok) {
            throw new Error(`Unable to load markdown from ${src} (${response.status})`);
        }
        const markdown = await response.text();
        if (!this.isConnected) {
            return;
        }

        // markdown can contain raw HTML, so it is sanitized before it is added to the page
        this.replaceChildren(sanitize(marked(markdown)));
    }

    // connect component
    connectedCallback() {
        console.info('MarkDown Component Connected');

        if (!buildComponent(html, css, this)) {
            return; // already built (it was moved in the page)
        }

        const dataSrc = this.getAttribute('data-src');
        if (!dataSrc) {
            console.warn('c-markdown needs a data-src attribute.');
            return;
        }

        // full URLs are loaded as they are; anything else comes from the app's assets/content directory
        const src = /^https?:\/\//.test(dataSrc)
            ? dataSrc
            : `${moonsault.currentAppPath}assets/content/${dataSrc}`;

        this.getMarkdownFile(src).catch((err) => {
            console.error(err);
            if (this.isConnected) {
                const notice = document.createElement('p');
                notice.className = 'alert danger';
                notice.setAttribute('role', 'alert');
                notice.textContent = err.message;
                this.replaceChildren(notice);
            }
        });
    }
});
