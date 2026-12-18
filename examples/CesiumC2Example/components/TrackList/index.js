const componentName = 'c-track-list';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { store, tracks, selected, select, layers, text } from '../../tracks.js';

const STATUS_BADGES = { ok: '', alert: 'warning', lost: 'danger' };

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            this.rows = new Map(); // track id -> its row's elements
            this.list = this.querySelector('.track-rows');
            this.search = this.querySelector('.track-search');
            this.status = this.querySelector('.track-status');
            this.search.placeholder = text('searchPlaceholder');
            this.search.setAttribute('aria-label', text('searchPlaceholder'));
            this.status.setAttribute('aria-label', text('filterLabel'));
            this.search.addEventListener('input', this.render);
            this.status.addEventListener('change', this.render);
            this.list.addEventListener('click', (event) => {
                const row = event.target.closest('[data-track]');
                if (row) {
                    select(row.dataset.track);
                }
            });
        }
        store.addEventListener('tick', this.render);
        store.addEventListener('select', this.render);
        store.addEventListener('layers', this.render);
        this.render();
    }

    // disconnect component
    disconnectedCallback() {
        queueMicrotask(() => {
            if (!this.isConnected) {
                store.removeEventListener('tick', this.render);
                store.removeEventListener('select', this.render);
                store.removeEventListener('layers', this.render);
            }
        });
    }

    /**
     * Gives the row for a track, making it (and adding it to the list) the
     * first time; after that it's only updated.
     *
     * @param {object} track - The track.
     * @returns {object} The row's elements: item, button, symbol, speed, and badge.
     */
    row(track) {
        if (!this.rows.has(track.id)) {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'track-row';
            button.dataset.track = track.id;
            const symbol = document.createElement('span');
            symbol.className = `symbol ${track.kind}`;
            const name = document.createElement('span');
            name.className = 'name';
            name.textContent = track.name;
            const kind = document.createElement('span');
            kind.className = 'kind';
            kind.textContent = text(`kind_${track.kind}`);
            const speed = document.createElement('span');
            speed.className = 'speed';
            const badge = document.createElement('span');
            button.append(symbol, name, kind, speed, badge);
            item.append(button);
            this.list.append(item);
            this.rows.set(track.id, { item, button, symbol, speed, badge });
        }
        return this.rows.get(track.id);
    }

    /** Shows the tracks that match the search, the status filter, and the layers shown, with the selected one marked and the count. */
    render = () => {
        const query = this.search.value.trim().toLowerCase();
        const status = this.status.value;
        const shownKinds = layers();
        const selectedId = selected()?.id;
        let count = 0;
        for (const track of tracks()) {
            const { item, button, symbol, speed, badge } = this.row(track);
            const matches = shownKinds[track.kind]
                && (status === 'all' || track.status === status)
                && (query === '' || track.name.toLowerCase().includes(query));
            item.hidden = !matches;
            count += matches ? 1 : 0;
            button.setAttribute('aria-current', String(track.id === selectedId));
            symbol.classList.toggle('lost', track.status === 'lost');
            speed.textContent = `${Math.round(track.speed)} kn`;
            badge.className = `badge ${STATUS_BADGES[track.status]}`;
            badge.textContent = text(`status_${track.status}`);
        }
        this.querySelector('.track-count').textContent = text('trackCount', { shown: count, all: tracks().length });
        this.querySelector('.track-empty').hidden = count > 0;
    };
});
