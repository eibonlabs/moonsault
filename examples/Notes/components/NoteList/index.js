const componentName = 'c-note-list';

import { buildComponent } from '../../../../lib/moonsault.js';
import { notesStore } from '../../store.js';
import { t, shortDate, noteTitle, notePreview } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: the notes, newest first, with a search box and a New note
// button. Choosing a note (or making one) fires `note-open` (bubbles) with
// its id, and the page shows it
customElements.define(componentName, class extends HTMLElement {

    #selected = '';
    #error = '';

    /**
     * Marks the note that's shown in the editor (aria-current) and scrolls it
     * into view.
     *
     * @param {string} id - The note's id ('' for none).
     */
    select(id) {
        this.#selected = id || '';
        for (const button of this.querySelectorAll('.note-list-item')) {
            const current = button.dataset.id === this.#selected;
            button.setAttribute('aria-current', String(current));
            if (current) {
                button.scrollIntoView({ block: 'nearest' });
            }
        }
    }

    #open(id) {
        this.dispatchEvent(new CustomEvent('note-open', { bubbles: true, detail: { id } }));
    }

    // the list is drawn again whenever the notes change, here or in another window
    #render = () => {
        if (!this.querySelector('.note-list-items')) {
            return;
        }
        const search = this.querySelector('input[name="search"]').value;
        const notes = notesStore.list(search);
        const items = notes.map((note) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'note-list-item';
            button.dataset.id = note.id;
            button.setAttribute('aria-current', String(note.id === this.#selected));

            // textContent: notes are the user's text, never HTML
            const title = document.createElement('span');
            title.className = 'note-list-title';
            title.textContent = noteTitle(note);
            const date = document.createElement('time');
            date.className = 'note-list-date';
            date.dateTime = new Date(note.updated).toISOString();
            date.textContent = shortDate(note.updated);
            const preview = document.createElement('span');
            preview.className = 'note-list-preview';
            preview.textContent = notePreview(note);
            button.append(title, date, preview);

            const item = document.createElement('li');
            item.append(button);
            return item;
        });
        this.querySelector('.note-list-items').replaceChildren(...items);

        const empty = this.querySelector('.note-list-empty');
        empty.hidden = notes.length > 0 && !this.#error;
        if (this.#error) {
            empty.textContent = t(this.#error);
        } else if (!notesStore.loaded) {
            empty.textContent = t('loading');
        } else {
            empty.textContent = search.trim() ? t('noMatches', { search: search.trim() }) : t('noNotes');
        }
    };

    /**
     * Shows a problem in place of the list.
     *
     * @param {string} key - The message's key in localization.js ('' clears it).
     */
    showError(key) {
        this.#error = key || '';
        this.#render();
    }

    // text that's set from code, in the current language
    #translate = () => {
        const search = this.querySelector('input[name="search"]');
        if (search) {
            search.placeholder = t('searchPlaceholder');
            this.querySelector('.note-list-items').setAttribute('aria-label', t('notesListLabel'));
            this.#render();
        }
    };

    // connect component
    connectedCallback() {
        // listeners are removed when the list leaves the page, and added again if it comes back
        document.addEventListener('notes-changed', this.#render);
        document.addEventListener('moonsault:languagechange', this.#translate);
        if (!buildComponent(html, css, this)) {
            this.#render();
            return;
        }

        this.querySelector('input[name="search"]').addEventListener('input', this.#render);
        this.querySelector('.note-list-new').addEventListener('click', async (event) => {
            const button = event.currentTarget;
            button.disabled = true;
            try {
                const note = await notesStore.create();
                this.querySelector('input[name="search"]').value = '';
                this.showError('');
                this.#open(note.id);
            } catch (err) {
                console.error('Notes: the note could not be created.', err);
                this.showError('createFailed');
            } finally {
                button.disabled = false;
            }
        });
        this.querySelector('.note-list-items').addEventListener('click', (event) => {
            const button = event.target.closest('.note-list-item');
            if (button) {
                this.#open(button.dataset.id);
            }
        });
        this.#translate();
    }

    disconnectedCallback() {
        document.removeEventListener('notes-changed', this.#render);
        document.removeEventListener('moonsault:languagechange', this.#translate);
    }
});
