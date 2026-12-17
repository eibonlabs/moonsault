const componentName = 'p-equipment';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// page: all the equipment, with search and filters (#/equipment)
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
    }
});
