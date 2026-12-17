const componentName = 'c-footer';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    // config and language are available on the moonsault object
    #showLanguage = () => {
        this.querySelector('.language').textContent = moonsault.config.languages[moonsault.language] || moonsault.language;
    };

    // connect component
    connectedCallback() {
        buildComponent(html, css, this);
        this.#showLanguage();
        // text that doesn't use data-localize is updated when the language
        // changes. added on every connect, because it's removed in disconnectedCallback
        document.addEventListener('moonsault:languagechange', this.#showLanguage);
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:languagechange', this.#showLanguage);
    }
});
