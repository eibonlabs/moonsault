const componentName = 'p-notes';

import { buildComponent } from '../../../../lib/moonsault.js';
import { desktop } from '../../../../lib/messages.js';
import { notesStore } from '../../store.js';
import { t } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: the list of notes and the note that's open (#/notes?id=...)
customElements.define(componentName, class extends HTMLElement {

    /**
     * Shows a note in the list and the editor (by default the one in the URL).
     * The router calls it when only the URL's parameters change
     * (data-on-hash-change), e.g. Back in the browser.
     *
     * @param {string} [id] - The note's id; defaults to the id URL parameter, and '' shows no note.
     */
    showNote(id = moonsault.params.id || '') {
        this.classList.toggle('notes-has-note', Boolean(id));
        moonsault.getComponent('c-note-list').select(id);
        moonsault.getComponent('c-note-editor').show(id);
    }

    // the browser tab's title, and in a desktop the window's title: the
    // note's title, so each window of the app says which note it has
    #showTitle = (event) => {
        const title = event.detail.title ? `${event.detail.title} – ${t('appTitle')}` : t('appTitle');
        document.title = title;
        desktop.setTitle(title);
    };

    // connect component
    connectedCallback() {
        this.setAttribute('data-on-hash-change', 'showNote');
        if (!buildComponent(html, css, this)) {
            return;
        }
        this.addEventListener('note-title', this.#showTitle);
        this.#load();
        // show a note chosen in the list at once (so typing can start right
        // away), and put it in the URL, which keeps it after a reload
        this.addEventListener('note-open', (event) => {
            this.showNote(event.detail.id);
            moonsault.navigate('#/notes', { id: event.detail.id });
        });
        this.showNote();
    }

    // loads the notes from the server, then shows the one in the URL
    async #load() {
        try {
            await notesStore.load();
            if (!this.isConnected) {
                return;
            }
            this.showNote();
        } catch (err) {
            console.error('Notes: the notes could not be loaded.', err);
            if (this.isConnected) {
                moonsault.getComponent('c-note-list')?.showError(err.status === 404 ? 'noService' : 'loadFailed');
            }
        }
    }
});
