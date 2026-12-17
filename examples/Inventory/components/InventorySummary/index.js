const componentName = 'c-inventory-summary';

import { buildComponent } from '../../../../lib/moonsault.js';
import { inventoryStore } from '../../store.js';
import { money, count, stockLevel } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: totals for the whole inventory
customElements.define(componentName, class extends HTMLElement {

    #items = [];
    #requests = 0;
    #onInventoryChanged = () => this.refresh();
    #onLanguageChange = () => this.render();

    /**
     * Reloads the items and shows the totals (only the newest request is
     * shown if several finish out of order).
     *
     * @returns {Promise<void>}
     */
    async refresh() {
        // only the newest request is shown, if they finish out of order
        const request = ++this.#requests;
        try {
            const items = await inventoryStore.list();
            if (request !== this.#requests) {
                return;
            }
            this.#items = items;
            this.querySelector('.error').hidden = true;
        } catch {
            if (request !== this.#requests) {
                return;
            }
            this.querySelector('.error').hidden = false;
        }
        this.render();
    }

    /**
     * Shows the totals for the items already loaded (in the current language).
     */
    render() {
        const items = this.#items;
        const low = items.filter((item) => stockLevel(item) !== '').length;
        this.querySelector('.items').textContent = count(items.length);
        this.querySelector('.units').textContent = count(items.reduce((sum, item) => sum + item.quantity, 0));
        this.querySelector('.value').textContent = money(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
        this.querySelector('.low').textContent = count(low);
        this.querySelector('.attention').classList.toggle('has-low', low > 0);
    }

    // connect component
    connectedCallback() {
        buildComponent(html, css, this);
        // added on every connect, because they're removed in disconnectedCallback
        document.addEventListener('inventory-changed', this.#onInventoryChanged);
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        this.refresh();
    }

    disconnectedCallback() {
        document.removeEventListener('inventory-changed', this.#onInventoryChanged);
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
