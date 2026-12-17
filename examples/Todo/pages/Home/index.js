const componentName = 'p-home';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    #model = {};

    /**
     * Sets the search field from the q URL parameter. The router calls it
     * when the URL parameters change on this route.
     */
    showSearch() {
        this.querySelector('input[name="q"]').value = moonsault.params.q || '';
    }

    /**
     * Searches the todos by navigating to #/home with the query as the q URL
     * parameter (an empty query clears the search).
     *
     * @param {string} query - The text to search for.
     */
    search(query) {
        moonsault.navigate('#/home', query.trim() === '' ? {} : { q: query.trim() });
    }

    // connect component
    connectedCallback() {
        // the page itself also wants to know when URL parameters change
        this.setAttribute('data-on-hash-change', 'showSearch');

        if (!buildComponent(html, css, this)) {
            return;
        }
        console.info('Home Page Connected');

        this.showSearch();

        this.querySelector('form.search').addEventListener('submit', (event) => {
            event.preventDefault();
            this.search(this.querySelector('input[name="q"]').value);
        });
        this.querySelector('.clear-search').addEventListener('click', () => this.search(''));

        // the last added title is shown in .added-title, and the message is
        // only shown once there is one
        bind(this.#model, 'lastAdded', '', this.querySelector('.added-title'), (title) => {
            this.querySelector('.added-message').hidden = title === '';
        });

        // custom event from the c-add-todo child component
        this.addEventListener('todo-added', (event) => {
            this.#model.lastAdded = event.detail.title;
        });
    }
});
