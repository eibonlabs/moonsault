const componentName = 'c-header';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    #onHashChange = () => this.highlightCurrentRoute();

    /**
     * Marks the navigation link for the current route with aria-current="page"
     * and removes the mark from the other links. An item's page (#/item)
     * counts as part of Items.
     */
    highlightCurrentRoute() {
        const current = window.location.hash.split('?')[0];
        const route = current === '#/item' ? '#/items' : current;
        for (const link of this.querySelectorAll('nav a')) {
            if (link.getAttribute('href') === route) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        }
    }

    // connect component
    connectedCallback() {
        buildComponent(html, css, this);
        // the route changes on clicks, the back button, and navigate().
        // added on every connect, because it's removed in disconnectedCallback
        this.highlightCurrentRoute();
        window.addEventListener('hashchange', this.#onHashChange);
    }

    disconnectedCallback() {
        window.removeEventListener('hashchange', this.#onHashChange);
    }
});
