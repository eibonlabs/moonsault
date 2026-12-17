const componentName = 'c-check-in-dialog';

import { buildComponent } from '../../../../lib/moonsault.js';
import { equipmentStore } from '../../store.js';
import { t, describeError } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: a dialog to check an item back in. Open it with open(item).
customElements.define(componentName, class extends HTMLElement {

    #item = null;
    #saving = false;

    /**
     * Opens the dialog, empty, for an item.
     *
     * @param {object} item - The item.
     */
    open(item) {
        this.#item = item;
        const form = this.querySelector('form');
        form.reset();
        this.#showError(null);
        this.querySelector('h2').textContent = t('checkInTitle', { name: item.name });
        this.querySelector('dialog').showModal();
    }

    #showError(error) {
        const message = this.querySelector('.alert.danger');
        message.textContent = error ? describeError(error) : '';
        message.hidden = !error;
    }

    // saves before closing, so nothing typed is lost if it fails
    async #submit(form) {
        if (this.#saving) {
            return;
        }
        this.#saving = true;
        this.#showError(null);
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            await equipmentStore.checkIn(this.#item.id, { condition: form.elements.condition.value, note: form.elements.note.value.trim() });
            this.querySelector('dialog').close();
        } catch (error) {
            this.#showError(error);
        } finally {
            this.#saving = false;
            button.disabled = false;
        }
    }

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        const form = this.querySelector('form');
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            this.#submit(form);
        });
        form.querySelector('.cancel').addEventListener('click', () => this.querySelector('dialog').close());
    }
});
