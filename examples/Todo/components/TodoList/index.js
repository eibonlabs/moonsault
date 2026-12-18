const componentName = 'c-todo-list';

import { buildComponent } from '../../../../lib/moonsault.js';
import { todoStore } from '../../store.js';
import '../TodoItem/index.js';
import '../EmptyState/index.js';
import html from './html.js';
import css from './css.js';

const filters = {
    all: () => true,
    active: (todo) => !todo.done,
    completed: (todo) => todo.done
};

// web component. data-filter is "all", "active" or "completed". The "q" URL
// parameter filters by title. Add data-on-hash-change="refresh" to update
// when URL parameters change.
customElements.define(componentName, class extends HTMLElement {

    #onTodosChanged = () => this.refresh();

    /**
     * Reloads the todos and shows the ones that match data-filter and the q
     * URL parameter.
     *
     * @returns {Promise<object[]>} The todos shown.
     */
    async refresh() {
        const filter = filters[this.dataset.filter] || filters.all;
        const query = (moonsault.params.q || '').trim();
        const loading = this.querySelector('.loading');
        const errorEl = this.querySelector('.list-error');
        errorEl.hidden = true;
        loading.hidden = false;

        try {
            let todos = (await todoStore.list()).filter(filter);
            if (!this.isConnected) {
                return [];
            }
            if (query !== '') {
                todos = todos.filter((todo) => todo.title.toLowerCase().includes(query.toLowerCase()));
            }

            this.querySelector('.results').hidden = query === '';
            this.querySelector('.query').textContent = query;

            this.querySelector('.todos').replaceChildren(...todos.map((todo) => {
                const item = document.createElement('c-todo-item');
                item.setAttribute('data-id', todo.id);
                item.setAttribute('data-title', todo.title);
                item.setAttribute('data-done', String(todo.done));
                const li = document.createElement('li');
                li.append(item);
                return li;
            }));

            this.querySelector('c-empty-state').hidden = todos.length > 0;
            return todos;
        } catch (err) {
            if (this.isConnected) {
                errorEl.textContent = err.message || moonsault.localization[moonsault.language]?.errorMessage || 'Could not load todos.';
                errorEl.hidden = false;
            }
            return [];
        } finally {
            if (this.isConnected) {
                loading.hidden = true;
            }
        }
    }

    /**
     * Deletes every completed todo.
     *
     * @returns {Promise<void>}
     */
    async clearCompleted() {
        const errorEl = this.querySelector('.list-error');
        errorEl.hidden = true;
        try {
            const todos = await todoStore.list();
            for (const todo of todos.filter((item) => item.done)) {
                await todoStore.remove(todo.id);
            }
        } catch (err) {
            if (this.isConnected) {
                errorEl.textContent = err.message || moonsault.localization[moonsault.language]?.errorMessage || 'Could not clear completed todos.';
                errorEl.hidden = false;
            }
        }
    }

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            console.info('TodoList Component Connected');
        }

        // added on every connect, because it's removed in disconnectedCallback
        document.addEventListener('todos-changed', this.#onTodosChanged);
        this.refresh();
    }

    // stop listening when the page is removed
    disconnectedCallback() {
        document.removeEventListener('todos-changed', this.#onTodosChanged);
    }
});
