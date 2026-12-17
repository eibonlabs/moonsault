const componentName = 'c-layers';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { store, layers, setLayer, counts } from '../../tracks.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        const shown = layers();
        for (const box of this.querySelectorAll('input[data-layer]')) {
            box.checked = shown[box.dataset.layer];
            box.addEventListener('change', () => setLayer(box.dataset.layer, box.checked));
        }
        store.addEventListener('tick', this.showCounts);
        this.showCounts();
    }

    // disconnect component
    disconnectedCallback() {
        queueMicrotask(() => {
            if (!this.isConnected) {
                store.removeEventListener('tick', this.showCounts);
            }
        });
    }

    /** Shows how many tracks there are of each kind, next to its layer. */
    showCounts = () => {
        const count = counts();
        for (const output of this.querySelectorAll('[data-count]')) {
            output.textContent = count[output.dataset.count];
        }
    };
});
