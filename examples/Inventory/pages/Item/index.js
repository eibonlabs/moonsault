const componentName = 'p-item';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import { inventoryStore } from '../../store.js';
import { t, describeError, count, stockLevel } from '../../format.js';
import html from './html.js';
import css from './css.js';

// the item's details that can be edited on this page
const FIELDS = { sku: '', name: '', category: '', location: '', reorderLevel: 0, unitPrice: 0 };

// page: one item (#/item?id=3): its stock, a form to adjust stock, its
// details, and its history
customElements.define(componentName, class extends HTMLElement {

    #model = {};
    #item = null;
    #onInventoryChanged = (event) => {
        const changed = event.detail.item;
        if (changed && this.#item && changed.id === this.#item.id) {
            this.#showStock(changed);
        }
    };
    #onLanguageChange = () => {
        if (this.#item) {
            this.#showStock(this.#item);
        }
    };

    #showStock(item) {
        this.#item = item;
        this.querySelector('.title').textContent = item.name;
        this.querySelector('.quantity').textContent = count(item.quantity);
        const level = stockLevel(item);
        const badge = this.querySelector('.stock .badge');
        badge.hidden = level === '';
        badge.className = level === '' ? 'badge' : `badge ${level === 'out' ? 'danger' : 'warning'}`; // the theme's badges
        badge.textContent = level === '' ? '' : t(level === 'out' ? 'badgeOut' : 'badgeLow');
    }

    #showError(err) {
        const error = this.querySelector('.details .error');
        error.textContent = err ? describeError(err) : '';
        error.hidden = !err;
    }

    /**
     * Loads and shows the item in the id URL parameter, or a "not found" or
     * error message. The router also calls it when only the parameters change
     * (see connectedCallback).
     *
     * @returns {Promise<void>}
     */
    async load() {
        const id = moonsault.params.id;
        // show "Loading" instead of the previous item while the next one loads
        this.#item = null;
        this.querySelector('.status').hidden = false;
        this.querySelector('.item').hidden = true;
        this.querySelector('.not-found').hidden = true;
        this.querySelector('.load-error').hidden = true;
        this.querySelector('.saved').hidden = true;
        this.#showError(null);

        let item = null;
        let failed = false;
        try {
            item = id === undefined ? null : await inventoryStore.get(id);
        } catch (err) {
            // 404: the item doesn't exist; anything else: it couldn't be loaded
            failed = err.status !== 404;
        }
        if (id !== moonsault.params.id) {
            return; // the parameters changed while loading
        }
        this.querySelector('.status').hidden = true;
        this.querySelector('.load-error').hidden = !failed;
        this.querySelector('.not-found').hidden = failed || item !== null;
        this.querySelector('.item').hidden = item === null;
        if (!item) {
            return;
        }
        this.#showStock(item);
        for (const field of Object.keys(FIELDS)) {
            this.#model[field] = item[field];
        }
        this.querySelector('c-stock-adjuster').dataset.id = item.id;
        this.querySelector('c-movement-history').dataset.id = item.id;
    }

    async #save(form) {
        this.querySelector('.saved').hidden = true;
        this.#showError(null);
        if (!form.reportValidity()) {
            return;
        }
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            const changes = {};
            for (const field of Object.keys(FIELDS)) {
                changes[field] = this.#model[field];
            }
            const item = await inventoryStore.update(this.#item.id, changes);
            this.#showStock(item);
            this.querySelector('.saved').hidden = false;
        } catch (err) {
            this.#showError(err);
        } finally {
            button.disabled = false;
        }
    }

    async #delete() {
        try {
            await inventoryStore.remove(this.#item.id);
            moonsault.navigate('#/items');
        } catch (err) {
            this.#showError(err);
        }
    }

    // connect component
    connectedCallback() {
        // reload when only the URL parameters change (#/item?id=1 -> ?id=2)
        this.setAttribute('data-on-hash-change', 'load');
        // added on every connect, because they're removed in disconnectedCallback
        document.addEventListener('inventory-changed', this.#onInventoryChanged);
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);

        if (!buildComponent(html, css, this)) {
            return;
        }
        const form = this.querySelector('form.details');
        // two-way: loading sets the fields, and typing updates #model
        for (const [field, initial] of Object.entries(FIELDS)) {
            bind(this.#model, field, initial, form.elements[field]);
        }
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            this.#save(form);
        });
        // asks first: the dialog's returnValue is the value of the button chosen
        const confirmDelete = this.querySelector('dialog.confirm-delete');
        form.querySelector('.delete').addEventListener('click', () => {
            confirmDelete.returnValue = '';
            confirmDelete.showModal();
        });
        confirmDelete.addEventListener('close', () => {
            if (confirmDelete.returnValue === 'delete') {
                this.#delete();
            }
        });
        this.load();
    }

    disconnectedCallback() {
        document.removeEventListener('inventory-changed', this.#onInventoryChanged);
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
