const componentName = 'p-desktop';

import { buildComponent } from '../../../../lib/moonsault.js';
import '../../../../lib/windows.js';
import '../../components/HelloWorld/index.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    #windowsOpened = 0;

    // opens a window from code: any element can be its content
    #openWindow() {
        this.#windowsOpened += 1;
        const note = document.createElement('div');
        note.className = 'desktop-note';
        note.textContent = `Window ${this.#windowsOpened}, opened with desktop.open().`;
        this.querySelector('m-desktop').open({ title: `Window ${this.#windowsOpened}`, content: note, width: 320, height: 160 });
    }

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.querySelector('.desktop-new-window').addEventListener('click', () => this.#openWindow());
    }
});
