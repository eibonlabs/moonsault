const componentName = 'c-movement-history';

import { buildComponent } from '../../../../lib/moonsault.js';
import { inventoryStore } from '../../store.js';
import { t, count, date } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: the stock movements of the item in data-id, newest first
customElements.define(componentName, class extends HTMLElement {

    static observedAttributes = ['data-id'];

    #movements = [];
    #onInventoryChanged = () => this.refresh();
    #onLanguageChange = () => this.render();

    attributeChangedCallback() {
        if (this.isConnected && this.querySelector('ol')) {
            this.refresh();
        }
    }

    /**
     * Reloads the stock movements of the item in data-id and shows them.
     * Does nothing without a data-id.
     *
     * @returns {Promise<void>}
     */
    async refresh() {
        const id = this.dataset.id;
        if (!id) {
            return;
        }
        try {
            const movements = await inventoryStore.movements(id);
            if (id !== this.dataset.id) {
                return; // a different item was chosen while loading
            }
            this.#movements = movements;
            this.querySelector('.error').hidden = true;
        } catch (err) {
            if (id !== this.dataset.id) {
                return; // a different item was chosen while loading
            }
            this.#movements = [];
            // the item was just deleted: nothing to show, and no error either
            this.querySelector('.error').hidden = err.status === 404;
        }
        this.render();
    }

    /**
     * Shows the movements already loaded, or the empty message.
     */
    render() {
        const list = this.querySelector('ol');
        list.replaceChildren(...this.#movements.map((movement) => {
            const item = document.createElement('li');

            const change = document.createElement('span');
            change.className = `change ${movement.change > 0 ? 'in' : 'out'}`;
            change.textContent = `${movement.change > 0 ? '+' : '−'}${count(Math.abs(movement.change))}`;

            const reason = document.createElement('span');
            reason.textContent = t(`reason_${movement.reason}`);

            const note = document.createElement('span');
            note.className = 'muted';
            note.textContent = movement.note;

            const time = document.createElement('time');
            time.dateTime = movement.at;
            time.textContent = date(movement.at);

            item.append(change, reason, note, time);
            return item;
        }));
        const failed = !this.querySelector('.error').hidden;
        list.hidden = failed || this.#movements.length === 0;
        this.querySelector('.empty').hidden = failed || this.#movements.length > 0;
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
