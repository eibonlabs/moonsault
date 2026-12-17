const componentName = 'c-_TEMPLATE_';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {
    
    // connect component
    connectedCallback() {
        // buildComponent returns false if this was already built (e.g. it was
        // moved in the page), so one-time setup like adding event listeners
        // isn't repeated
        if (!buildComponent(html, css, this)) {
            return;
        }
        console.info('_TEMPLATE_ Component Connected');
    }
});