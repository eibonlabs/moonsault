const componentName = 'p-detail';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import { todoStore } from '../../store.js';
import html from './html.js';
import css from './css.js';

// web component. shows the todo in the "id" URL parameter.
customElements.define(componentName, class extends HTMLElement {

    #todo = null;

    // the form's fields, bound two-way: typing updates the model, and setting
    // the model updates the fields
    #form = {};

    /**
     * Loads the todo in the id URL parameter into the form (or shows "not
     * found") and links to the next todo. Called on load, and by the router
     * when the id parameter changes.
     *
     * @returns {Promise<void>}
     */
    async load() {
        const id = moonsault.params.id;
        const form = this.querySelector('form.edit');
        this.querySelector('.saved').hidden = true;

        try {
            this.#todo = await todoStore.get(id);
        } catch {
            this.#todo = null;
        }

        this.querySelector('.not-found').hidden = this.#todo !== null;
        form.hidden = this.#todo === null;

        if (this.#todo) {
            this.#form.title = this.#todo.title;
            this.#form.done = this.#todo.done;
        }

        // link to the next todo with a plain link
        const todos = await todoStore.list();
        const index = todos.findIndex((todo) => this.#todo && todo.id === this.#todo.id);
        const next = todos[(index + 1) % todos.length];
        const nextLink = this.querySelector('.next');
        nextLink.hidden = !next;
        if (next) {
            nextLink.setAttribute('href', `#/detail?id=${next.id}`);
        }
    }

    // connect component
    connectedCallback() {
        this.setAttribute('data-on-hash-change', 'load');

        if (!buildComponent(html, css, this)) {
            return;
        }
        console.info('Detail Page Connected');

        const form = this.querySelector('form.edit');
        bind(this.#form, 'title', '', form.elements.title);
        bind(this.#form, 'done', false, form.elements.done);

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            await todoStore.update(this.#todo.id, { title: this.#form.title, done: this.#form.done });
            this.querySelector('.saved').hidden = false;
        });

        this.load();
    }
});
