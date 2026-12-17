const componentName = 'p-items';

import { buildComponent } from '../../../../lib/moonsault.js';
import { inventoryStore } from '../../store.js';
import html from './html.js';
import css from './css.js';

// page: all items, filtered by the URL parameters q, category, and low=1
// (so filtered lists can be bookmarked and shared), and a form to add items
customElements.define(componentName, class extends HTMLElement {

    /**
     * Sets the filter form's fields from the URL parameters. The router calls
     * it when the URL parameters change on this route.
     */
    showFilters() {
        const form = this.querySelector('form.filters');
        form.elements.q.value = moonsault.params.q || '';
        form.elements.category.value = moonsault.params.category || '';
        form.elements.low.checked = moonsault.params.low === '1';
    }

    /**
     * Shows the items that match these filters, by navigating to #/items
     * with them as URL parameters (empty filters are left out).
     *
     * @param {object} [filters]
     * @param {string} [filters.q=''] - Text to search for in the SKU, name, and location.
     * @param {string} [filters.category=''] - The category to show.
     * @param {boolean} [filters.low=false] - Shows only items that are low or out of stock.
     */
    filter({ q = '', category = '', low = false } = {}) {
        const params = {};
        if (q.trim() !== '') {
            params.q = q.trim();
        }
        if (category !== '') {
            params.category = category;
        }
        if (low) {
            params.low = '1';
        }
        moonsault.navigate('#/items', params);
    }

    /**
     * Fills the category filter with the categories in use, then sets the
     * form's fields from the URL parameters.
     *
     * @returns {Promise<void>}
     */
    async showCategories() {
        const select = this.querySelector('select[name="category"]');
        try {
            const categories = [...new Set((await inventoryStore.list()).map((item) => item.category))]
                .sort((a, b) => a.localeCompare(b, moonsault.language));
            select.replaceChildren(select.options[0], ...categories.map((category) => {
                const option = document.createElement('option');
                option.value = category;
                option.textContent = category;
                return option;
            }));
        } catch {
            // the item table shows the error
        }
        this.showFilters();
    }

    // connect component
    connectedCallback() {
        // the page itself also wants to know when URL parameters change
        this.setAttribute('data-on-hash-change', 'showFilters');

        if (!buildComponent(html, css, this)) {
            return;
        }
        const form = this.querySelector('form.filters');
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            this.filter({ q: form.elements.q.value, category: form.elements.category.value, low: form.elements.low.checked });
        });
        form.querySelector('.clear').addEventListener('click', () => this.filter());

        // a new item may have a new category (custom event from c-item-form)
        this.addEventListener('item-added', () => this.showCategories());
        this.showCategories();
    }
});
