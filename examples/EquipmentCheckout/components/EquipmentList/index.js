const componentName = 'c-equipment-list';

import { buildComponent } from '../../../../lib/moonsault.js';
import { equipmentStore } from '../../store.js';
import { t, formatDay, photoUrl, showBadge, statusOf } from '../../format.js';
import html from './html.js';
import css from './css.js';

/**
 * Makes text easy to search in: small letters, without accents.
 *
 * @param {string} text - The text.
 * @returns {string} The text to compare.
 */
const plain = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Picks the items that match the filters in the URL.
 *
 * @param {object[]} items - All the items.
 * @returns {object[]} The items to show.
 */
const filterItems = (items) => {
    const { q = '', category = '', status = '' } = moonsault.params;
    const words = plain(q).split(/\s+/).filter((word) => word !== '');
    return items.filter((item) => {
        const text = plain([item.name, item.tag, item.location, item.description, item.checkout?.person ?? ''].join(' '));
        return words.every((word) => text.includes(word))
            && (category === '' || item.category === category)
            && (status === '' || statusOf(item) === status);
    });
};

/**
 * Makes a paragraph.
 *
 * @param {string} text - Its text.
 * @returns {HTMLParagraphElement} The paragraph.
 */
const paragraph = (text) => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
};

/**
 * Makes an item's row in the list.
 *
 * @param {object} item - The item.
 * @returns {HTMLLIElement} The row.
 */
const row = (item) => {
    const li = document.createElement('li');
    li.className = 'panel';

    const photo = document.createElement('img');
    photo.src = photoUrl(item);
    photo.alt = ''; // the name is next to it
    photo.loading = 'lazy';

    const about = document.createElement('div');
    about.className = 'about';
    const name = document.createElement('a');
    name.className = 'name';
    name.href = `#/item?id=${encodeURIComponent(item.id)}`;
    name.textContent = item.name;
    about.append(name, paragraph([t(`category_${item.category}`), item.tag, item.location].filter((part) => part !== '').join(' · ')));

    const state = document.createElement('div');
    state.className = 'state';
    state.append(showBadge(document.createElement('span'), 'status', statusOf(item)));
    if (item.checkout) {
        state.append(paragraph(t('heldBy', { person: item.checkout.person, due: formatDay(item.checkout.due) })));
    } else if (item.condition !== 'good') {
        state.append(showBadge(document.createElement('span'), 'condition', item.condition));
    }

    li.append(photo, about, state);
    return li;
};

// web component: the equipment that matches the filters in the URL
customElements.define(componentName, class extends HTMLElement {

    #onEquipmentChanged = () => this.render();
    #onLanguageChange = () => this.render();

    /**
     * Shows the items that match the filters, by name, or why there are none.
     * The router calls it when the filters in the URL change.
     */
    render() {
        const { items, failed } = equipmentStore;
        this.querySelector('.status').hidden = items !== null || failed;
        this.querySelector('.error').hidden = !failed;
        const matches = filterItems(items || []).sort((a, b) => a.name.localeCompare(b.name, moonsault.language));
        this.querySelector('.items').replaceChildren(...matches.map(row));
        const count = this.querySelector('.count');
        count.hidden = !items || items.length === 0;
        count.textContent = t('showing', { shown: matches.length, total: items ? items.length : 0 });
        this.querySelector('.no-matches').hidden = !items || items.length === 0 || matches.length > 0;
        this.querySelector('.no-equipment').hidden = !items || items.length > 0;
    }

    // connect component
    connectedCallback() {
        this.setAttribute('data-on-hash-change', 'render');
        if (buildComponent(html, css, this)) {
            this.querySelector('.retry').addEventListener('click', () => equipmentStore.refresh());
        }
        // added on every connect, because they're removed in disconnectedCallback
        document.addEventListener('equipment-changed', this.#onEquipmentChanged);
        document.addEventListener('moonsault:languagechange', this.#onLanguageChange);
        this.render();
    }

    disconnectedCallback() {
        document.removeEventListener('equipment-changed', this.#onEquipmentChanged);
        document.removeEventListener('moonsault:languagechange', this.#onLanguageChange);
    }
});
