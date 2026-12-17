const componentName = 'c-status-summary';

import { buildComponent } from '../../../../lib/moonsault.js';
import { equipmentStore } from '../../store.js';
import { t, statusOf } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: how many items are available, out, and overdue, on every
// page. Each number links to those items. It also keeps the store up to date
// with what other people change, for every component that shows equipment.
customElements.define(componentName, class extends HTMLElement {

    #timer = null;
    #onEquipmentChanged = () => this.render();
    #onLanguageChange = () => this.render();
    #onVisibilityChange = () => {
        if (!document.hidden) {
            equipmentStore.refresh();
        }
    };

    /**
     * Shows the numbers, or dashes until the equipment is loaded.
     */
    render() {
        this.querySelector('nav').setAttribute('aria-label', t('summaryLabel'));
        for (const status of ['available', 'out', 'overdue']) {
            this.querySelector(`.${status}`).textContent = equipmentStore.items
                ? equipmentStore.items.filter((item) => statusOf(item) === status).length
                : '–';
        }
    }

    // connect component
    connectedCallback() {
        buildComponent(html, css, this);
        // added on every connect, because they're removed in disconnectedCallback
        document.addEventListener('equipment-changed', this.#onEquipmentChanged);
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        document.addEventListener('visibilitychange', this.#onVisibilityChange);
        this.#timer = setInterval(this.#onVisibilityChange, moonsault.config.refreshSeconds * 1000);
        this.render();
        equipmentStore.refresh();
    }

    disconnectedCallback() {
        clearInterval(this.#timer);
        document.removeEventListener('equipment-changed', this.#onEquipmentChanged);
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
        document.removeEventListener('visibilitychange', this.#onVisibilityChange);
    }
});
