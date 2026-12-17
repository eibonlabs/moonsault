const componentName = 'p-settings';

import { buildComponent } from '../../../../lib/moonsault.js';
import { todoStore } from '../../store.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        console.info('Settings Page Connected');

        // the app's config.js is available as moonsault.config
        this.querySelector('.config').textContent = JSON.stringify(moonsault.config, null, 2);

        this.querySelector('.reset').addEventListener('click', () => todoStore.reset());
    }
});
