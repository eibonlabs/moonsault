const componentName = 'p-item';

import { buildComponent } from '../../../../lib/moonsault.js';
import { equipmentStore } from '../../store.js';
import { t, describeError, formatDay, photoUrl, showBadge, statusOf } from '../../format.js';
import html from './html.js';
import css from './css.js';

// page: one item (#/item?id=3), with its photo, details, and history, and
// what can be done with it
customElements.define(componentName, class extends HTMLElement {

    #id = null;
    #item = null;
    #requests = 0;
    #onEquipmentChanged = () => this.#refresh();
    #onLanguageChange = () => {
        if (this.#item) {
            this.render();
        }
    };

    /**
     * Shows the item in the URL's id parameter. The router calls it when the
     * parameter changes.
     *
     * @returns {Promise<void>}
     */
    async load() {
        this.#id = moonsault.params.id ?? '';
        this.#item = null;
        this.querySelector('article').hidden = true;
        this.querySelector('.loading').hidden = false;
        this.#showError(null);
        await this.#refresh();
    }

    // loads the item again, e.g. after it was checked out, here or by someone else
    async #refresh() {
        const id = this.#id;
        if (id === null) {
            return;
        }
        const request = ++this.#requests;
        let loaded = null;
        try {
            loaded = await equipmentStore.get(id);
        } catch (error) {
            if (request !== this.#requests) {
                return;
            }
            this.#showError(error);
            if (error.code === 'notFound') {
                this.#item = null; // deleted by someone else
            }
        }
        if (request !== this.#requests) {
            return; // a newer request has the answer, or the page was left
        }
        this.querySelector('.loading').hidden = true;
        if (loaded) {
            this.#showError(null);
            this.#item = loaded.item;
            this.render();
            this.querySelector('c-checkout-history').setHistory(loaded.history);
        }
        this.querySelector('article').hidden = this.#item === null;
    }

    /**
     * Shows the item that's loaded.
     */
    render() {
        const item = this.#item;
        const status = statusOf(item);
        const photo = this.querySelector('.photo');
        photo.src = photoUrl(item);
        photo.alt = t('photoAlt', { name: item.name });
        this.querySelector('h1').textContent = item.name;
        showBadge(this.querySelector('.state .badge'), 'status', status);
        this.querySelector('.holder').textContent = item.checkout
            ? t(status === 'overdue' ? 'overdueFrom' : 'checkedOutTo', {
                person: item.checkout.person,
                out: formatDay(item.checkout.out),
                due: formatDay(item.checkout.due)
            })
            : '';
        this.querySelector('.check-out').hidden = item.checkout !== null;
        this.querySelector('.check-in').hidden = item.checkout === null;
        this.querySelector('.category').textContent = t(`category_${item.category}`);
        for (const field of ['tag', 'location', 'description']) {
            this.querySelector(`.${field}`).textContent = item[field] || t('notGiven');
        }
        showBadge(this.querySelector('dd > span'), 'condition', item.condition);
    }

    #showError(error) {
        const message = this.querySelector(':scope > .alert');
        message.textContent = error ? describeError(error) : '';
        message.hidden = !error;
    }

    #askToDelete(dialog) {
        const { name, checkout } = this.#item;
        this.querySelector('.what').textContent = t('confirmDeleteText', { name });
        const stillOut = this.querySelector('.still-out');
        stillOut.hidden = checkout === null;
        stillOut.textContent = checkout ? t('confirmDeleteOut', { person: checkout.person }) : '';
        dialog.returnValue = ''; // Escape closes it without a value
        dialog.showModal();
    }

    async #delete() {
        const id = this.#id;
        this.#requests++;
        this.#id = null; // it's about to be gone: don't try to load it again
        try {
            await equipmentStore.remove(id);
            moonsault.navigate('#/equipment');
        } catch (error) {
            this.#id = id;
            this.#showError(error);
        }
    }

    // connect component
    connectedCallback() {
        this.setAttribute('data-on-hash-change', 'load');
        // added on every connect, because they're removed in disconnectedCallback
        document.addEventListener('equipment-changed', this.#onEquipmentChanged);
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.querySelector('.check-out').addEventListener('click', () => this.querySelector('c-check-out-dialog').open(this.#item));
        this.querySelector('.check-in').addEventListener('click', () => this.querySelector('c-check-in-dialog').open(this.#item));
        this.querySelector('.edit').addEventListener('click', () => moonsault.navigate('#/edit-item', { id: this.#id }));
        const dialog = this.querySelector('dialog.confirm-delete');
        this.querySelector('.delete').addEventListener('click', () => this.#askToDelete(dialog));
        dialog.addEventListener('close', () => {
            if (dialog.returnValue === 'delete') {
                this.#delete();
            }
        });
        this.load();
    }

    disconnectedCallback() {
        this.#id = null;
        this.#requests++;
        document.removeEventListener('equipment-changed', this.#onEquipmentChanged);
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
