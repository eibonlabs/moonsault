const componentName = 'c-note-editor';

import { buildComponent } from '../../../../lib/moonsault.js';
import { notesStore } from '../../store.js';
import { t, longDate, noteTitle } from '../../format.js';
import html from './html.js';
import css from './css.js';

// web component: edits one note, saving it on the server a moment after each
// change. Fires `note-title` (bubbles) when the note's title changes, so the
// page can show it
customElements.define(componentName, class extends HTMLElement {

    #id = '';
    #note = null;      // the note as it was last loaded or saved
    #dirty = false;    // changes typed but not saved yet
    #conflict = null;  // the version saved elsewhere while this one was being typed
    #saving = null;    // the save in progress
    #timer = 0;
    #emptyKey = 'chooseNote';
    #statusKey = '';
    #statusError = false;

    /**
     * Shows a note by its id, after saving the one shown. Shows a message
     * instead if there's no id or no such note, and moves the focus to the
     * title of a new, empty note.
     *
     * @param {string} id - The note's id ('' for none).
     */
    show(id) {
        if ((id || '') === this.#id && this.#note) {
            return; // already shown (the URL caught up with a note opened from the list)
        }
        this.save();
        this.#id = id || '';
        const note = this.#id ? notesStore.get(this.#id) : null;
        if (!note) {
            this.#showEmpty(this.#id && notesStore.loaded ? 'notFound' : 'chooseNote');
            return;
        }
        this.#load(note);
        if (!note.title && !note.body) {
            this.#field('title').focus();
        }
    }

    /**
     * Saves what's been typed now, without waiting for the save delay. Saves
     * run one at a time, and nothing is saved while there's a conflict.
     *
     * @param {object} [options]
     * @param {boolean} [options.unload=false] - True when saving on pagehide.
     * @returns {Promise<void>} Resolves when it's saved.
     */
    save({ unload = false } = {}) {
        clearTimeout(this.#timer);
        if (!this.#dirty || !this.#id || this.#conflict) {
            return this.#saving || Promise.resolve();
        }
        const id = this.#id;
        const changes = { title: this.#field('title').value, body: this.#field('body').value };
        const baseUpdated = this.#note?.updated;
        this.#dirty = false;
        // one save at a time: the next one starts from the version this one saves
        const previous = this.#saving || Promise.resolve();
        let tracked;
        tracked = previous.then((last) => {
            const effectiveBase = last?.id === id ? last.updated : baseUpdated;
            return this.#saveNow(id, changes, effectiveBase, { unload });
        }).finally(() => {
            if (this.#saving === tracked) {
                this.#saving = null;
            }
        });
        this.#saving = tracked;
        return tracked;
    }

    async #saveNow(id, changes, baseUpdated, { unload = false } = {}) {
        try {
            const saved = await notesStore.update(id, changes, baseUpdated, { keepalive: unload });
            if (id !== this.#id) {
                return saved ? { id, updated: saved.updated } : null; // another note is shown now
            }
            if (!saved) {
                this.#showEmpty('deletedElsewhere');
                return null;
            }
            this.#note = saved;
            if (!this.#dirty) {
                this.#status('saved');
            }
            this.#showMeta();
            return { id, updated: saved.updated };
        } catch (err) {
            if (id !== this.#id) {
                return null;
            }
            this.#dirty = true;
            if (err.status === 409 && err.note) {
                this.#showConflict(err.note);
            } else {
                console.error('Notes: the note could not be saved.', err);
                this.#status('saveFailed', true);
            }
            return null;
        }
    }

    #field(name) {
        return this.querySelector(`.note-editor-form [name="${name}"]`);
    }

    #status(key, error = false) {
        this.#statusKey = key;
        this.#statusError = error;
        const status = this.querySelector('.note-editor-status');
        status.textContent = key ? t(key) : '';
        status.classList.toggle('error', error);
    }

    #load(note) {
        this.#note = note;
        this.#dirty = false;
        this.#conflict = null;
        this.#emptyKey = '';
        this.querySelector('.note-editor-notice').hidden = true;
        this.querySelector('.note-editor-empty').hidden = true;
        this.querySelector('.note-editor-form').hidden = false;
        // keep the cursor where it was if the text changed in another window
        for (const name of ['title', 'body']) {
            const field = this.#field(name);
            if (field.value !== note[name]) {
                const { selectionStart, selectionEnd } = field;
                field.value = note[name];
                if (document.activeElement === field) {
                    field.setSelectionRange(selectionStart, selectionEnd);
                }
            }
        }
        this.#status('');
        this.#showMeta();
        this.#titleChanged();
    }

    #showEmpty(key) {
        clearTimeout(this.#timer);
        this.#id = '';
        this.#note = null;
        this.#dirty = false;
        this.#conflict = null;
        this.#emptyKey = key;
        const empty = this.querySelector('.note-editor-empty');
        empty.textContent = t(key);
        empty.hidden = false;
        this.querySelector('.note-editor-form').hidden = true;
        this.#titleChanged();
    }

    // the note was saved elsewhere while this window had changes that aren't
    // saved yet: saving stops until the user chooses which version to keep
    #showConflict(note) {
        clearTimeout(this.#timer);
        this.#conflict = note;
        this.#status('');
        this.querySelector('.note-editor-notice-text').textContent = t('changedElsewhere');
        this.querySelector('.note-editor-notice').hidden = false;
    }

    #showMeta() {
        this.querySelector('.note-editor-meta').textContent = this.#note ? t('edited', { date: longDate(this.#note.updated) }) : '';
    }

    #titleChanged() {
        const title = this.#note ? noteTitle({ title: this.#field('title').value }) : '';
        this.dispatchEvent(new CustomEvent('note-title', { bubbles: true, detail: { title } }));
    }

    #edited = (event) => {
        this.#dirty = true;
        if (!this.#conflict) {
            this.#status('saving');
            clearTimeout(this.#timer);
            this.#timer = setTimeout(() => this.save(), moonsault.config.saveDelay);
        }
        if (event.target.name === 'title') {
            this.#titleChanged();
        }
    };

    // the notes changed somewhere else (another window, browser, or computer)
    #notesChanged = (event) => {
        if (!event.detail.external || !this.#id || this.#saving) {
            return;
        }
        const note = notesStore.get(this.#id);
        if (!note) {
            this.#showEmpty('deletedElsewhere');
        } else if (note.updated !== this.#note.updated) {
            if (this.#dirty) {
                // don't throw away what's being typed: let the user choose
                this.#showConflict(note);
            } else {
                this.#load(note);
            }
        }
    };

    #translate = () => {
        if (!this.querySelector('.note-editor-form')) {
            return;
        }
        this.#field('title').placeholder = t('titlePlaceholder');
        this.#field('body').placeholder = t('bodyPlaceholder');
        if (this.#emptyKey) {
            this.querySelector('.note-editor-empty').textContent = t(this.#emptyKey);
        }
        if (this.#conflict) {
            this.querySelector('.note-editor-notice-text').textContent = t('changedElsewhere');
        }
        if (this.#statusKey) {
            this.#status(this.#statusKey, this.#statusError);
        }
        this.#showMeta();
        this.#titleChanged();
    };

    #confirmDelete() {
        const dialog = this.querySelector('.note-editor-confirm');
        this.querySelector('.note-editor-confirm-text').textContent = t('deleteQuestion', { title: noteTitle({ title: this.#field('title').value }) });
        dialog.returnValue = '';
        dialog.showModal();
    }

    async #delete() {
        const id = this.#id;
        clearTimeout(this.#timer);
        this.#dirty = false;
        try {
            await notesStore.remove(id);
            moonsault.navigate('#/notes', {});
        } catch (err) {
            console.error('Notes: the note could not be deleted.', err);
            this.#status('deleteFailed', true);
        }
    }

    // connect component
    connectedCallback() {
        document.addEventListener('notes-changed', this.#notesChanged);
        document.addEventListener('moonsault:languagechange', this.#translate);
        // save before the window or tab closes (the request finishes even then)
        window.addEventListener('pagehide', this.#saveUnload);
        if (!buildComponent(html, css, this)) {
            return;
        }

        const form = this.querySelector('.note-editor-form');
        form.addEventListener('input', this.#edited);
        form.addEventListener('submit', (event) => event.preventDefault());
        this.#field('title').addEventListener('keydown', (event) => {
            // Enter in the title goes on to the text
            if (event.key === 'Enter') {
                event.preventDefault();
                this.#field('body').focus();
            }
        });
        this.querySelector('.note-editor-back').addEventListener('click', () => moonsault.navigate('#/notes', {}));
        // a conflict: show the version saved elsewhere (dropping this window's changes)...
        this.querySelector('.note-editor-reload').addEventListener('click', () => {
            this.#load(this.#conflict);
        });
        // ...or keep this window's version, saving it over the other one
        this.querySelector('.note-editor-keep').addEventListener('click', () => {
            this.#note = this.#conflict;
            this.#conflict = null;
            this.querySelector('.note-editor-notice').hidden = true;
            this.#dirty = true;
            this.save();
        });
        this.querySelector('.note-editor-delete').addEventListener('click', () => this.#confirmDelete());
        const dialog = this.querySelector('.note-editor-confirm');
        dialog.addEventListener('close', () => {
            if (dialog.returnValue === 'delete' && this.#id) {
                this.#delete();
            }
        });
        this.#translate();
    }

    #saveUnload = () => this.save({ unload: true });

    disconnectedCallback() {
        this.save();
        document.removeEventListener('notes-changed', this.#notesChanged);
        document.removeEventListener('moonsault:languagechange', this.#translate);
        window.removeEventListener('pagehide', this.#saveUnload);
    }
});
