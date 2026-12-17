const componentName = 'p-completed';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        console.info('Completed Page Connected');

        // call the public API of a component on this page
        this.querySelector('.clear-completed').addEventListener('click', () => {
            moonsault.getComponent('c-todo-list').clearCompleted();
        });
    }
});
