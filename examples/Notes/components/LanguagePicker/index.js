const componentName = 'c-language-picker';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component: switches the language without reloading, and remembers it
customElements.define(componentName, class extends HTMLElement {

    /**
     * Switches the language (the page is translated in place), remembers it
     * in localStorage, and shows it in the picker.
     *
     * @param {string} language - The language code, e.g. "en".
     */
    setLanguage(language) {
        const used = moonsault.setLanguage(language);
        localStorage.setItem(moonsault.config.languageStorageKey, used);
        this.querySelector('select').value = used;
    }

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }

        const select = this.querySelector('select');
        for (const [code, name] of Object.entries(moonsault.config.languages)) {
            const option = document.createElement('option');
            option.value = code;
            option.textContent = name;
            select.append(option);
        }
        select.value = moonsault.language;
        select.addEventListener('change', () => this.setLanguage(select.value));
    }
});
