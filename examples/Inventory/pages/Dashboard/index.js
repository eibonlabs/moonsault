const componentName = 'p-dashboard';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// page: inventory totals, and the items that need reordering
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return; // already built (it was moved in the page)
        }
    }
});
