const componentName = 'c-stock-adjuster';

import { buildComponent } from '../../../../lib/moonsault.js';
import { localize } from '../../../../lib/localize.js';
import { inventoryStore } from '../../store.js';
import { describeError } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: records a stock movement for the item in data-id. The
// reasons come from the backend service: received and returned add stock,
// issued and damaged remove it, and a count correction sets the quantity to
// the amount counted. The server works out the change, so it's always based
// on the current quantity.
customElements.define(componentName, class extends HTMLElement {

    #reasons = {};

    get #isCount() {
        return this.#reasons[this.querySelector('select').value] === 0;
    }

    // a count correction asks for the counted quantity (0 or more)
    #updateAmountField() {
        const label = this.querySelector('.amount-label');
        label.setAttribute('data-localize', this.#isCount ? 'countedLabel' : 'amountLabel');
        localize(label);
        this.querySelector('input[name="amount"]').min = this.#isCount ? '0' : '1';
    }

    #showMessage(error, recorded = false) {
        const message = this.querySelector('.error');
        message.textContent = error ? describeError(error) : '';
        message.hidden = !error;
        this.querySelector('.success').hidden = !recorded;
    }

    async #loadReasons() {
        const select = this.querySelector('select');
        try {
            this.#reasons = await inventoryStore.reasons();
        } catch (err) {
            this.#showMessage(err);
            return;
        }
        select.replaceChildren(...Object.keys(this.#reasons).map((reason) => {
            const option = document.createElement('option');
            option.value = reason;
            option.setAttribute('data-localize', `reason_${reason}`);
            return option;
        }));
        // translated now, and again whenever the language changes
        localize(select);
        this.#updateAmountField();
    }

    async #submit(form) {
        this.#showMessage(null);
        if (!form.reportValidity()) {
            return;
        }
        const button = form.querySelector('button[type="submit"]');
        // disabled while saving, so a double click doesn't record it twice
        button.disabled = true;
        try {
            await inventoryStore.adjust(this.dataset.id, form.elements.reason.value,
                form.elements.amount.valueAsNumber, form.elements.note.value);
            form.elements.note.value = '';
            this.#showMessage(null, true);
        } catch (err) {
            this.#showMessage(err);
        } finally {
            button.disabled = false;
        }
    }

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        const form = this.querySelector('form');
        form.elements.reason.addEventListener('change', () => this.#updateAmountField());
        // hide the last result when the next movement is being entered
        form.addEventListener('input', () => {
            this.querySelector('.success').hidden = true;
        });
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            this.#submit(form);
        });
        this.#loadReasons();
    }
});
