const componentName = 'c-add-todo';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import { todoStore } from '../../store.js';
import html from './html.js';
import css from './css.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    #model = {};

    /**
     * Adds a todo with this title and fires a bubbling `todo-added` event
     * with the new todo as its detail.
     *
     * @param {string} title - The todo's title.
     * @returns {Promise<object>} The new todo.
     */
    async add(title) {
        const todo = await todoStore.add(title);
        // tell the parent (e.g. the page) that a todo was added
        this.dispatchEvent(new CustomEvent('todo-added', { detail: todo, bubbles: true }));
        return todo;
    }

    // connect component
    connectedCallback() {
        // buildComponent returns false if this component was already built (e.g. it was moved)
        if (!buildComponent(html, css, this)) {
            return;
        }
        console.info('AddTodo Component Connected');

        const max = moonsault.config.maxTitleLength;
        const input = this.querySelector('input');
        input.maxLength = max;

        // data binding: the counter follows the model
        bind(this.#model, 'charsLeft', max, this.querySelector('.chars-left'));
        input.addEventListener('input', () => {
            this.#model.charsLeft = max - input.value.length;
            input.removeAttribute('aria-invalid');
        });

        this.querySelector('form').addEventListener('submit', async (event) => {
            event.preventDefault();
            const errorEl = this.querySelector('.add-error');
            errorEl.hidden = true;
            const title = input.value.trim();
            if (title === '') {
                input.setAttribute('aria-invalid', 'true');
                return;
            }
            try {
                await this.add(title);
                input.value = '';
                this.#model.charsLeft = max;
            } catch (err) {
                errorEl.textContent = err.message || moonsault.localization[moonsault.language]?.errorMessage || 'Could not add todo.';
                errorEl.hidden = false;
            }
        });
    }
});
