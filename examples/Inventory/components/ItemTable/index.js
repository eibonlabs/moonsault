const componentName = 'c-item-table';

import { buildComponent } from '../../../../lib/moonsault.js';
import { localize } from '../../../../lib/localize.js';
import { inventoryStore } from '../../store.js';
import { t, money, count, stockLevel } from '../../format.js';
import html from './html.js';
import css from './css.js';

/**
 * Picks the items to show.
 *
 * data-filter="low" shows items that are low or out of stock (for the
 * dashboard). Otherwise the URL parameters filter the items: q (searches SKU,
 * name, and location), category, and low=1.
 *
 * @param {object[]} items - All the items.
 * @param {string} [filter] - The component's data-filter.
 * @returns {object[]} The items to show.
 */
const filterItems = (items, filter) => {
    if (filter === 'low') {
        return items.filter((item) => stockLevel(item) !== '');
    }
    const query = (moonsault.params.q || '').trim().toLowerCase();
    const category = moonsault.params.category || '';
    const lowOnly = moonsault.params.low === '1';
    return items.filter((item) =>
        (query === '' || `${item.sku} ${item.name} ${item.location}`.toLowerCase().includes(query))
        && (category === '' || item.category === category)
        && (!lowOnly || stockLevel(item) !== ''));
};

/**
 * Makes a table cell with this text.
 *
 * @param {string} text - The cell's text.
 * @param {string} [className] - A class for the cell.
 * @returns {HTMLTableCellElement} The cell.
 */
const cell = (text, className) => {
    const td = document.createElement('td');
    td.textContent = text;
    if (className) {
        td.className = className;
    }
    return td;
};

// web component: a table of items, each linking to its page.
// Add data-on-hash-change="render" to filter again when the URL parameters
// change, and data-empty="key" for the localization key of the text shown
// when there are no items (default: noItems).
customElements.define(componentName, class extends HTMLElement {

    #items = [];
    #requests = 0;
    #onInventoryChanged = () => this.refresh();
    #onLanguageChange = () => this.render();

    /**
     * Reloads the items and shows them (only the newest request is shown if
     * several finish out of order).
     *
     * @returns {Promise<void>}
     */
    async refresh() {
        // only the newest request is shown, if they finish out of order
        const request = ++this.#requests;
        let items = [];
        let failed = false;
        try {
            items = await inventoryStore.list();
        } catch {
            failed = true;
        }
        if (request !== this.#requests) {
            return;
        }
        this.#items = items;
        this.querySelector('.error').hidden = !failed;
        this.querySelector('.status').hidden = true;
        this.render();
    }

    /**
     * Shows the items already loaded that match the filter, sorted by name,
     * or the empty message.
     *
     * @returns {object[]} The items shown.
     */
    render() {
        const items = filterItems(this.#items, this.dataset.filter)
            .sort((a, b) => a.name.localeCompare(b.name, moonsault.language));

        this.querySelector('tbody').replaceChildren(...items.map((item) => {
            const row = document.createElement('tr');
            row.dataset.id = item.id;

            const name = document.createElement('td');
            const link = document.createElement('a');
            link.href = `#/item?id=${encodeURIComponent(item.id)}`;
            link.textContent = item.name;
            name.append(link);

            const quantity = cell(count(item.quantity), 'number');
            const level = stockLevel(item);
            if (level !== '') {
                const badge = document.createElement('span');
                badge.className = `badge ${level === 'out' ? 'danger' : 'warning'}`; // the theme's badges
                badge.textContent = t(level === 'out' ? 'badgeOut' : 'badgeLow');
                quantity.append(badge);
            }

            row.append(cell(item.sku, 'sku'), name, cell(item.category), cell(item.location), quantity,
                cell(money(item.quantity * item.unitPrice), 'number'));
            return row;
        }));

        const failed = !this.querySelector('.error').hidden;
        this.querySelector('.table-wrap').hidden = failed || items.length === 0;
        this.querySelector('.empty').hidden = failed || items.length > 0;
        return items;
    }

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this) && this.dataset.empty) {
            const empty = this.querySelector('.empty');
            empty.setAttribute('data-localize', this.dataset.empty);
            localize(empty);
        }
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
