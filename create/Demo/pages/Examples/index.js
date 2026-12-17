const componentName = 'p-examples';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return; // already built (it was moved in the page)
        }
        console.info('Examples Page Connected');
    }
});