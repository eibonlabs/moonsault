const componentName = 'c-equipment-filters';

import { buildComponent } from '../../../../lib/moonsault.js';
import { t, fillChoices } from '../../format.js';
import html from './html.js';
import css from './css.js';

const SEARCH_DELAY = 250; // milliseconds without typing before searching

// web component: the search and filters for the equipment. They're kept in
// the URL (#/equipment?q=...&category=...&status=...), where c-equipment-list
// reads them, so a filtered list can be bookmarked, and Back returns to it.
customElements.define(componentName, class extends HTMLElement {

    #timer = null;
    #searched = null; // the search in the URL, as far as this component knows
    #onLanguageChange = () => this.translate();

    /**
     * Sets the text that data-localize can't: the menus' choices and the
     * search field's placeholder.
     */
    translate() {
        const { q, category, status } = this.querySelector('form').elements;
        q.placeholder = t('searchPlaceholder');
        fillChoices(category, 'category', moonsault.config.categories);
        fillChoices(status, 'status', ['available', 'out', 'overdue']);
    }

    /**
     * Shows the filters in the URL. The router calls it when they change.
     */
    showFilters() {
        const { q, category, status } = this.querySelector('form').elements;
        const { q: search = '' } = moonsault.params;
        // a search typed here is already in the field, maybe with more typed since
        if (search !== this.#searched) {
            clearTimeout(this.#timer);
            q.value = search;
            this.#searched = search;
        }
        category.value = moonsault.params.category || '';
        status.value = moonsault.params.status || '';
        this.querySelector('.clear').disabled = Object.keys(moonsault.params).length === 0;
    }

    // typing changes the current history entry, so Back doesn't stop at each pause
    #apply({ replace = false } = {}) {
        clearTimeout(this.#timer);
        // another page may have been chosen while waiting to search
        if (!this.isConnected || moonsault.currentRoute !== '#/equipment') {
            return;
        }
        const params = {};
        for (const field of this.querySelector('form').elements) {
            if (field.name && field.value.trim() !== '') {
                params[field.name] = field.value.trim();
            }
        }
        this.#searched = params.q || '';
        moonsault.navigate('#/equipment', params, { replace });
    }

    // connect component
    connectedCallback() {
        this.setAttribute('data-on-hash-change', 'showFilters');
        if (buildComponent(html, css, this)) {
            const form = this.querySelector('form');
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                this.#apply();
            });
            form.elements.q.addEventListener('input', () => {
                clearTimeout(this.#timer);
                this.#timer = setTimeout(() => this.#apply({ replace: true }), SEARCH_DELAY);
            });
            form.elements.category.addEventListener('change', () => this.#apply());
            form.elements.status.addEventListener('change', () => this.#apply());
            form.querySelector('.clear').addEventListener('click', () => {
                form.elements.q.value = '';
                form.elements.category.value = '';
                form.elements.status.value = '';
                this.#apply();
                form.elements.q.focus();
            });
        }
        // added on every connect, because it's removed in disconnectedCallback
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        this.translate();
        this.showFilters();
    }

    disconnectedCallback() {
        clearTimeout(this.#timer);
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
