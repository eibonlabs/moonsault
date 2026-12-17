const componentName = 'c-checkout-history';

import { buildComponent } from '../../../../lib/moonsault.js';
import { t, formatDay, showBadge } from '../../format.js';
import html from './html.js';
import css from './css.js';

/**
 * Makes a table cell.
 *
 * @param {string|HTMLElement} content - What's in it.
 * @param {string} [className=''] - Its class.
 * @returns {HTMLTableCellElement} The cell.
 */
const cell = (content, className = '') => {
    const td = document.createElement('td');
    td.className = className;
    td.append(content);
    return td;
};

// web component: the times an item was lent. Give it them with setHistory().
customElements.define(componentName, class extends HTMLElement {

    #history = [];
    #onLanguageChange = () => this.setHistory(this.#history);

    /**
     * Shows an item's checkouts.
     *
     * @param {object[]} history - The checkouts, newest first.
     */
    setHistory(history) {
        this.#history = history;
        this.querySelector('.empty').hidden = history.length > 0;
        this.querySelector('.table-wrap').hidden = history.length === 0;
        this.querySelector('tbody').replaceChildren(...history.map((checkout) => {
            const row = document.createElement('tr');
            row.append(
                cell(checkout.person, 'words'),
                cell(formatDay(checkout.out), 'day'),
                cell(formatDay(checkout.due), 'day'),
                cell(checkout.in ? formatDay(checkout.in) : t('stillOut'), 'day'),
                cell(checkout.condition ? showBadge(document.createElement('span'), 'condition', checkout.condition) : ''),
                cell(checkout.note, 'words')
            );
            return row;
        }));
    }

    // connect component
    connectedCallback() {
        buildComponent(html, css, this);
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
