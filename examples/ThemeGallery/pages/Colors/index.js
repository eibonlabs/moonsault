const componentName = 'p-colors';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

customElements.define(componentName, class extends HTMLElement {

    // says which theme and mode are shown, and why the mode: chosen, or the system's
    #showMode = () => {
        const text = moonsault.localization[moonsault.language];
        const theme = moonsault.themes.find((entry) => entry.name === moonsault.theme);
        const label = typeof theme?.label === 'string' ? theme.label : theme?.label?.[moonsault.language] ?? moonsault.theme;
        const mode = moonsault.scheme === 'dark' ? text.modeDark : text.modeLight;
        const reason = moonsault.mode === 'system' ? text.modeFromSystem : text.modeChosen;
        this.querySelector('.mode-note').textContent = text.modeNote
            .replace('{theme}', label)
            .replace('{mode}', mode)
            .replace('{reason}', reason);
    };

    connectedCallback() {
        // removed when the page is left, and added again if it comes back
        document.addEventListener('moonsault:themechange', this.#showMode);
        document.addEventListener('moonsault:languagechange', this.#showMode);
        if (!buildComponent(html, css, this)) {
            this.#showMode();
            return;
        }
        this.#showMode();
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:themechange', this.#showMode);
        document.removeEventListener('moonsault:languagechange', this.#showMode);
    }
});
