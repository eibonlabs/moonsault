const componentName = 'p-edit-item';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import { equipmentStore } from '../../store.js';
import { t, describeError, fillChoices } from '../../format.js';
import html from './html.js';
import css from './css.js';

// the fields, with their values for a new item
const NEW_ITEM = { name: '', tag: '', category: 'laptop', location: '', condition: 'good', description: '' };

// page: a form to add an item (#/edit-item) or change one (#/edit-item?id=3)
customElements.define(componentName, class extends HTMLElement {

    #model = {};
    #id = null;
    #saving = false;
    #onLanguageChange = () => this.translate();

    /**
     * Sets the text that data-localize can't: the title and the menus' choices.
     */
    translate() {
        const { category, condition } = this.querySelector('form').elements;
        this.querySelector('h1').textContent = t(this.#id === null ? 'addTitle' : 'editTitle');
        fillChoices(category, 'category', moonsault.config.categories);
        fillChoices(condition, 'condition', moonsault.config.conditions);
    }

    /**
     * Shows the item in the URL's id parameter in the form, or an empty form
     * without one. The router calls it when the parameters change.
     *
     * @returns {Promise<void>}
     */
    async load() {
        const id = moonsault.params.id ?? null;
        const form = this.querySelector('form');
        this.#id = id;
        this.translate();
        this.#showError(null);
        form.hidden = true;
        let item = { ...NEW_ITEM, photo: null };
        if (id !== null) {
            this.querySelector('.loading').hidden = false;
            try {
                ({ item } = await equipmentStore.get(id));
            } catch (error) {
                item = null;
                if (id === this.#id) {
                    this.#showError(error);
                }
            }
            if (id !== this.#id) {
                return; // another item was chosen while loading
            }
            this.querySelector('.loading').hidden = true;
        }
        if (item) {
            for (const field of Object.keys(NEW_ITEM)) {
                this.#model[field] = item[field];
            }
            this.querySelector('c-photo-picker').show(item);
            form.hidden = false;
        }
    }

    #showError(error) {
        const message = this.querySelector(':scope > .alert');
        message.textContent = error ? describeError(error) : '';
        message.hidden = !error;
    }

    async #save(form) {
        if (this.#saving) {
            return;
        }
        const id = this.#id;
        const button = form.querySelector('button[type="submit"]');
        this.#saving = true;
        this.#showError(null);
        button.disabled = true;
        try {
            const fields = Object.fromEntries(Object.keys(NEW_ITEM).map((field) => [field, this.#model[field]]));
            // undefined (no change) is left out of the JSON
            const photo = await this.querySelector('c-photo-picker').getPhoto();
            const item = await equipmentStore.save(id, { ...fields, photo });
            if (this.isConnected && id === this.#id) {
                moonsault.navigate('#/item', { id: item.id });
            }
        } catch (error) {
            this.#showError(error);
        } finally {
            this.#saving = false;
            button.disabled = false;
        }
    }

    // connect component
    connectedCallback() {
        this.setAttribute('data-on-hash-change', 'load');
        // added on every connect, because it's removed in disconnectedCallback
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        if (!buildComponent(html, css, this)) {
            return;
        }
        const form = this.querySelector('form');
        this.translate(); // the menus need their choices before they're bound
        for (const [field, value] of Object.entries(NEW_ITEM)) {
            bind(this.#model, field, value, form.elements[field]);
        }
        form.elements.category.addEventListener('change', () => {
            this.querySelector('c-photo-picker').setCategory(form.elements.category.value);
        });
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            this.#save(form);
        });
        form.querySelector('.cancel').addEventListener('click', () => {
            if (this.#id === null) {
                moonsault.navigate('#/equipment');
            } else {
                moonsault.navigate('#/item', { id: this.#id });
            }
        });
        this.load();
    }

    disconnectedCallback() {
        this.#id = undefined; // an answer that comes later isn't for this page
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
