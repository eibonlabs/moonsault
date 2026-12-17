const componentName = 'c-track-details';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { store, selected, select, text, formatPosition, formatTime } from '../../tracks.js';

const STATUS_BADGES = { ok: 'success', alert: 'warning', lost: 'danger' };
const KIND_BADGES = { air: 'accent', sea: 'teal', ground: 'violet' };

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.querySelector('.fly-to').addEventListener('click', () => moonsault.getComponent('c-globe')?.flyToSelected());
        this.querySelector('.clear').addEventListener('click', () => select(null));
        store.addEventListener('tick', this.render);
        store.addEventListener('select', this.render);
        this.render();
    }

    // disconnect component
    disconnectedCallback() {
        queueMicrotask(() => {
            if (!this.isConnected) {
                store.removeEventListener('tick', this.render);
                store.removeEventListener('select', this.render);
            }
        });
    }

    /** Shows the selected track's details, or the empty message when none is selected. */
    render = () => {
        const track = selected();
        this.querySelector('.details-empty').hidden = Boolean(track);
        this.querySelector('.details').hidden = !track;
        if (!track) {
            return;
        }
        const set = (selector, value) => {
            this.querySelector(selector).textContent = value;
        };
        set('.details-name', track.name);
        const kind = this.querySelector('.details-kind');
        kind.className = `badge ${KIND_BADGES[track.kind]} details-kind`;
        kind.textContent = text(`kind_${track.kind}`);
        const status = this.querySelector('.details-status');
        status.className = `badge ${STATUS_BADGES[track.status]} details-status`;
        status.textContent = text(`status_${track.status}`);
        set('.details-position', formatPosition(track.latitude, track.longitude));
        set('.details-altitude', track.kind === 'air' ? `${track.altitude.toLocaleString(moonsault.language)} ft` : '—');
        set('.details-speed', `${Math.round(track.speed)} kn`);
        set('.details-heading', `${String(Math.round(track.heading) % 360).padStart(3, '0')}°`);
        set('.details-area', track.area ? text(track.area.nameKey) : text('noArea'));
        set('.details-contact', `${formatTime(track.lastContact)} UTC`);
        set('.details-id', track.id.toUpperCase());
    };
});
