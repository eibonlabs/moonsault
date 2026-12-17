const componentName = 'c-clock';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

/** How often the time is updated (ms). */
const TICK = 15000;

// web component
customElements.define(componentName, class extends HTMLElement {

    #timer = null;
    #time = null;

    // shows the time in the app's language
    #render = () => {
        const now = new Date();
        const time = this.#time;
        time.dateTime = now.toISOString();
        time.textContent = now.toLocaleTimeString(moonsault.language || undefined, { hour: 'numeric', minute: '2-digit' });
        time.title = now.toLocaleDateString(moonsault.language || undefined, { dateStyle: 'full' });
    };

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            // the first time only: the element that shows the time
            this.#time = this.querySelector('.clock-time');
        }
        // every time it's connected, also after a move: disconnectedCallback stops these
        this.#render();
        clearInterval(this.#timer);
        this.#timer = setInterval(this.#render, TICK);
        document.addEventListener('moonsault:languagechange', this.#render);
    }

    disconnectedCallback() {
        clearInterval(this.#timer);
        document.removeEventListener('moonsault:languagechange', this.#render);
    }
});
