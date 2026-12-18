const componentName = 'c-event-log';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { store, events, clearEvents, select, text, formatTime } from '../../tracks.js';

const SHOWN = 100; // the newest events in the list
const IMPORTANT = ['warning', 'danger'];

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            this.list = this.querySelector('.event-rows');
            this.filter = this.querySelector('.event-filter');
            this.filter.setAttribute('aria-label', text('eventFilterLabel'));
            this.filter.addEventListener('change', this.renderAll);
            this.querySelector('.event-clear').addEventListener('click', clearEvents);
            this.list.addEventListener('click', (event) => {
                const row = event.target.closest('[data-track]');
                if (row) {
                    select(row.dataset.track);
                }
            });
        }
        store.addEventListener('event', this.onEvent);
        this.renderAll();
    }

    // disconnect component
    disconnectedCallback() {
        queueMicrotask(() => {
            if (!this.isConnected) {
                store.removeEventListener('event', this.onEvent);
            }
        });
    }

    /**
     * Tells whether the list shows this event with the chosen filter (all
     * events, or only warnings and dangers).
     *
     * @param {object} event - The event.
     * @returns {boolean} True if it's shown.
     */
    shows(event) {
        return this.filter.value === 'all' || IMPORTANT.includes(event.severity);
    }

    /**
     * Makes an event's row: its time, a badge, and the text; a button that
     * selects the track when the event has one.
     *
     * @param {object} event - The event.
     * @returns {HTMLElement} The list item.
     */
    row(event) {
        const item = document.createElement('li');
        const row = document.createElement(event.trackId ? 'button' : 'div');
        row.className = `event-row ${event.severity}`;
        if (event.trackId) {
            row.type = 'button';
            row.dataset.track = event.trackId;
        }
        const time = document.createElement('time');
        time.dateTime = event.time.toISOString();
        time.textContent = formatTime(event.time);
        const badge = document.createElement('span');
        badge.className = `badge ${event.severity === 'info' ? 'accent' : event.severity}`;
        badge.textContent = text(`severity_${event.severity}`);
        const message = document.createElement('span');
        message.className = 'message';
        message.textContent = text(event.key, event.values);
        // the whole text, for when it's cut short
        row.title = message.textContent;
        row.append(time, badge, message);
        item.append(row);
        return item;
    }

    /**
     * Adds a new event to the top of the list if the filter shows it, or
     * shows the list again when the log was cleared.
     *
     * @param {CustomEvent} change - The tracks' `event` event.
     * @param {?object} change.detail - The new event, or null when the log was cleared.
     */
    onEvent = ({ detail: event }) => {
        if (!event) {
            this.renderAll(); // cleared
            return;
        }
        if (this.shows(event)) {
            this.list.prepend(this.row(event));
            while (this.list.children.length > SHOWN) {
                this.list.lastElementChild.remove();
            }
            this.showEmpty();
        }
    };

    /** Shows the newest events (up to SHOWN) that pass the filter, in place of the list. */
    renderAll = () => {
        this.list.replaceChildren(...events().filter((event) => this.shows(event)).slice(0, SHOWN).map((event) => this.row(event)));
        this.showEmpty();
    };

    /**
     * Shows the "no events" message when the list is empty, and hides it otherwise.
     */
    showEmpty() {
        this.querySelector('.event-empty').hidden = this.list.children.length > 0;
    }
});
