const componentName = 'p-error';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// page: shown for an address that isn't in routes.js
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
    }
});
