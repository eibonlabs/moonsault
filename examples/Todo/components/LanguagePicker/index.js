const componentName = 'c-language-picker';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    /**
     * Switches the language (the page is translated in place) and remembers
     * it in localStorage.
     *
     * @param {string} language - The language code, e.g. "en".
     */
    setLanguage(language) {
        const used = moonsault.setLanguage(language);
        localStorage.setItem(moonsault.config.languageStorageKey, used);
    }

    // connect component
    connectedCallback() {
        // buildComponent returns false if this component was already built (e.g. it was moved)
        if (!buildComponent(html, css, this)) {
            return;
        }
        console.info('LanguagePicker Component Connected');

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
