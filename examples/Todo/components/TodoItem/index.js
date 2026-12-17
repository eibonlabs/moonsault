const componentName = 'c-todo-item';

import { buildComponent } from '../../../../lib/moonsault.js';
import { todoStore } from '../../store.js';
import html from './html.js';
import css from './css.js';

// web component. the todo is passed in through attributes:
// data-id, data-title and data-done ("true" or "false").
customElements.define(componentName, class extends HTMLElement {

    static observedAttributes = ['data-title', 'data-done'];

    // called whenever data-title or data-done changes
    attributeChangedCallback() {
        this.render();
    }

    /**
     * Shows the title and done state from the data-title and data-done
     * attributes. Does nothing before the component is built.
     */
    render() {
        const title = this.querySelector('.title');
        if (!title) {
            // not built yet; connectedCallback will render
            return;
        }
        // textContent, not innerHTML, so titles can't inject HTML
        title.textContent = this.dataset.title;
        this.querySelector('.toggle').checked = this.dataset.done === 'true';
    }

    // connect component
    connectedCallback() {
        // buildComponent returns false if this component was already built (e.g. it was moved)
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.render();

        this.querySelector('.toggle').addEventListener('change', (event) => {
            todoStore.update(this.dataset.id, { done: event.target.checked });
        });

        this.querySelector('.delete').addEventListener('click', () => {
            todoStore.remove(this.dataset.id);
        });

        // navigate to the detail page with the id as a URL parameter
        this.querySelector('.details').addEventListener('click', (event) => {
            event.preventDefault();
            moonsault.navigate('#/detail', { id: this.dataset.id });
        });
    }
});
