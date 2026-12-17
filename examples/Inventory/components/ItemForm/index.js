const componentName = 'c-item-form';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import { inventoryStore } from '../../store.js';
import { describeError } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: a form to add an item. Fires an "item-added" event (which
// bubbles) with the new item in event.detail.item.
customElements.define(componentName, class extends HTMLElement {

    // fills the category suggestions with the categories already in use
    async #suggestCategories() {
        try {
            const categories = [...new Set((await inventoryStore.list()).map((item) => item.category))].sort();
            this.querySelector('datalist').replaceChildren(...categories.map((category) => {
                const option = document.createElement('option');
                option.value = category;
                return option;
            }));
        } catch {
            // suggestions are optional
        }
    }

    #model = {};
    #saving = false;

    #showError(err) {
        const error = this.querySelector('.error');
        error.textContent = err ? describeError(err) : '';
        error.hidden = !err;
    }

    #updateButton() {
        this.querySelector('button[type="submit"]').disabled =
            this.#saving || (this.#model.sku || '').trim() === '' || (this.#model.name || '').trim() === '';
    }

    async #submit(form) {
        this.#showError(null);
        this.querySelector('.success').hidden = true;
        if (this.#saving || !form.reportValidity()) {
            return;
        }
        const fields = form.elements;
        // the button is disabled while saving, so a double click adds it once
        this.#saving = true;
        this.#updateButton();
        try {
            const item = await inventoryStore.add({
                sku: fields.sku.value,
                name: fields.name.value,
                category: fields.category.value,
                location: fields.location.value,
                quantity: fields.quantity.valueAsNumber,
                reorderLevel: fields.reorderLevel.valueAsNumber,
                unitPrice: fields.unitPrice.valueAsNumber
            });
            const link = this.querySelector('.added-link');
            link.textContent = item.name;
            link.href = `#/item?id=${encodeURIComponent(item.id)}`;
            this.querySelector('.success').hidden = false;
            form.reset();
            this.#model.sku = '';
            this.#model.name = '';
            this.#suggestCategories();
            this.dispatchEvent(new CustomEvent('item-added', { bubbles: true, detail: { item } }));
        } catch (err) {
            this.#showError(err);
        } finally {
            this.#saving = false;
            this.#updateButton();
        }
    }

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        const form = this.querySelector('form');
        const update = () => this.#updateButton();

        // two-way: typing updates #model, and setting #model updates the fields
        bind(this.#model, 'sku', '', form.elements.sku, update);
        bind(this.#model, 'name', '', form.elements.name, update);

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            this.#submit(form);
        });
        this.#suggestCategories();
    }
});
