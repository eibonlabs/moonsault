const componentName = 'p-typography';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// HTML elements as the theme's base.css styles them: nothing here but layout
customElements.define(componentName, class extends HTMLElement {
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
    }
});
