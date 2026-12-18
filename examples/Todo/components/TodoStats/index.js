const componentName = 'c-todo-stats';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import { todoStore } from '../../store.js';
import html from './html.js';
import css from './css.js';

// web component. it's in the layout (outside of #page), so it's on every page,
// and other code can find it with moonsault.getComponent('c-todo-stats').
customElements.define(componentName, class extends HTMLElement {

    #model = {};

    #onTodosChanged = () => this.refresh();

    /**
     * Reloads the todos and shows how many are done, remaining, and in all.
     *
     * @returns {Promise<void>}
     */
    async refresh() {
        try {
            const todos = await todoStore.list();
            if (!this.isConnected) {
                return;
            }
            const done = todos.filter((todo) => todo.done).length;
            // remaining is set before total, because the total callback reads it
            this.#model.done = done;
            this.#model.remaining = todos.length - done;
            this.#model.total = todos.length;
        } catch (err) {
            console.error(err);
        }
    }

    // connect component
    connectedCallback() {
        // the first time only: not again if this component is moved
        if (buildComponent(html, css, this)) {
            // data binding: changing the model updates the page
            bind(this.#model, 'remaining', 0, this.querySelector('.remaining-count'));
            bind(this.#model, 'done', 0, this.querySelector('.done-count'));
            bind(this.#model, 'total', 0, (total) => {
                this.querySelector('.all-done').hidden = !(total > 0 && this.#model.remaining === 0);
            });
        }

        // keep up to date when any component changes the todos. added on every
        // connect, because it's removed in disconnectedCallback
        document.addEventListener('todos-changed', this.#onTodosChanged);
        this.refresh();
    }

    disconnectedCallback() {
        document.removeEventListener('todos-changed', this.#onTodosChanged);
    }
});
