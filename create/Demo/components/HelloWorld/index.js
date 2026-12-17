const componentName = 'c-hello-world';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    /**
     * Says "Hello World!" in the component's dialog and logs a message to the
     * console. An example of a public method other code can call on the
     * component, and of a dialog in the site's theme (rather than alert()).
     */
    helloWorld() {
        this.querySelector('dialog').showModal();
        console.log('You called the public API!');
    }

    // connect component
    connectedCallback() {
        console.info('HelloWorld Component Connected');

        if (!buildComponent(html, css, this)) {
            return;
        }
        this.querySelector('#helloWorldButton').addEventListener('click', () => {
            this.helloWorld();
        })
    }
});