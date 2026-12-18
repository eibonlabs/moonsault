const componentName = 'p-buttons';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

customElements.define(componentName, class extends HTMLElement {

    #busyTimer = null;

    #text(key) {
        return moonsault.localization[moonsault.language][key];
    }

    // says which button was pressed, in the status line
    #pressed(button) {
        const name = (button.value || button.textContent).trim();
        this.querySelector('.pressed').textContent = this.#text('pressedButton').replace('{name}', name);
    }

    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }

        // labels for screen readers that data-localize doesn't set
        this.querySelector('.toolbar').setAttribute('aria-label', this.#text('toolbarLabel'));
        this.querySelector('.segmented').setAttribute('aria-label', this.#text('alignLabel'));

        for (const button of this.querySelectorAll('button, input[type="button"]')) {
            button.addEventListener('click', () => this.#pressed(button));
        }

        // toggle buttons in the toolbar
        for (const button of this.querySelectorAll('.toolbar > button[aria-pressed]')) {
            button.addEventListener('click', () => {
                button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
            });
        }

        // one of the group is pressed at a time
        const group = [...this.querySelectorAll('.segmented button')];
        for (const button of group) {
            button.addEventListener('click', () => {
                for (const other of group) {
                    other.setAttribute('aria-pressed', String(other === button));
                }
            });
        }

        // a button that's busy for a moment: disabled, with a spinner
        const busy = this.querySelector('.busy-demo');
        busy.addEventListener('click', () => {
            const label = busy.querySelector('span');
            busy.disabled = true;
            busy.setAttribute('aria-busy', 'true');
            label.textContent = this.#text('saving');
            clearTimeout(this.#busyTimer);
            this.#busyTimer = setTimeout(() => {
                this.#busyTimer = null;
                if (!this.isConnected) {
                    return;
                }
                busy.disabled = false;
                busy.removeAttribute('aria-busy');
                label.textContent = this.#text('saveChanges');
            }, 1500);
        });

        // the input buttons' form isn't sent anywhere
        this.querySelector('.input-buttons').addEventListener('submit', (event) => {
            event.preventDefault();
            this.#pressed(event.submitter);
        });
    }

    disconnectedCallback() {
        clearTimeout(this.#busyTimer);
        this.#busyTimer = null;
    }
});
