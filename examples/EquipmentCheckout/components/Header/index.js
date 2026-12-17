const componentName = 'c-header';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { t } from '../../format.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    #onHashChange = () => this.highlightCurrentRoute();
    #onLanguageChange = () => this.translate();

    /**
     * Sets the text that data-localize can't: the browser tab's title and the
     * navigation's label.
     */
    translate() {
        document.title = t('appTitle');
        this.querySelector('nav').setAttribute('aria-label', t('navLabel'));
    }

    /**
     * Marks the navigation link for the current route with aria-current="page"
     * and removes the mark from the other links. An item's pages count as part
     * of the equipment.
     */
    highlightCurrentRoute() {
        const { hash } = window.location;
        // an item's page is part of the list; #/edit-item with an id isn't adding one
        const route = hash === '#/edit-item' ? hash : '#/equipment';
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
        this.translate();
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        // the route changes on clicks, the back button, and navigate().
        // added on every connect, because it's removed in disconnectedCallback
        this.highlightCurrentRoute();
        window.addEventListener('hashchange', this.#onHashChange);
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
        window.removeEventListener('hashchange', this.#onHashChange);
    }
});
