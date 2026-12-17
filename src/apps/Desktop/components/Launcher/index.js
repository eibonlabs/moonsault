const componentName = 'c-launcher';

import { buildComponent } from '../../../../lib/moonsault.js';
import { loadApps } from '../../apps.js';
import html from './html.js';
import css from './css.js';

// web component: a button that shows the apps; choosing one fires a
// `launch-app` event (detail.app) that the desktop page opens
customElements.define(componentName, class extends HTMLElement {

    #button = null;
    #menu = null;

    get #isOpen() {
        return !this.#menu.hidden;
    }

    async #open() {
        this.#menu.hidden = false;
        this.#button.setAttribute('aria-expanded', 'true');
        document.addEventListener('pointerdown', this.#onOutside);
        // the list is loaded each time, so new apps show up without a reload
        const { apps, error } = await loadApps();
        if (!this.#isOpen) {
            return;
        }
        this.#render(apps, error);
        this.querySelector('.launcher-app')?.focus();
    }

    #close({ focusButton = false } = {}) {
        this.#menu.hidden = true;
        this.#button.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', this.#onOutside);
        if (focusButton) {
            this.#button.focus();
        }
    }

    #render(apps, error) {
        const items = apps.map((app) => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'launcher-app';
            const icon = document.createElement('img');
            icon.alt = '';
            icon.hidden = !app.icon;
            if (app.icon) {
                icon.src = app.icon;
            }
            const title = document.createElement('span');
            title.className = 'launcher-app-title';
            title.textContent = app.title;
            const description = document.createElement('span');
            description.className = 'launcher-app-description';
            description.textContent = app.description;
            button.append(icon, title, description);
            button.addEventListener('click', () => {
                this.#close();
                this.dispatchEvent(new CustomEvent('launch-app', { bubbles: true, detail: { app } }));
            });
            item.append(button);
            return item;
        });
        this.querySelector('.launcher-apps').replaceChildren(...items);
        this.querySelector('.launcher-empty').hidden = error || apps.length > 0;
        this.querySelector('.launcher-error').hidden = !error;
    }

    #onOutside = (event) => {
        if (!this.contains(event.target)) {
            this.#close();
        }
    };

    // Escape closes the menu; the arrow keys move between apps
    #onKey = (event) => {
        if (event.key === 'Escape' && this.#isOpen) {
            event.preventDefault();
            this.#close({ focusButton: true });
            return;
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
            return;
        }
        const apps = [...this.querySelectorAll('.launcher-app')];
        if (apps.length === 0 || !this.#menu.contains(document.activeElement)) {
            return;
        }
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const index = (apps.indexOf(document.activeElement) + step + apps.length) % apps.length;
        apps[index].focus();
    };

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.#button = this.querySelector('.launcher-button');
        this.#menu = this.querySelector('.launcher-menu');
        this.#button.addEventListener('click', () => (this.#isOpen ? this.#close() : this.#open()));
        this.addEventListener('keydown', this.#onKey);
    }

    disconnectedCallback() {
        document.removeEventListener('pointerdown', this.#onOutside);
    }
});
