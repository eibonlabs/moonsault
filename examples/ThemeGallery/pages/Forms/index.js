const componentName = 'p-forms';

import { buildComponent } from '../../../../lib/moonsault.js';
import { bind } from '../../../../lib/bind.js';
import html from './html.js';
import css from './css.js';

// the fields shown in the live preview, in order (the password isn't)
const PREVIEW = ['name', 'email', 'website', 'phone', 'role', 'team', 'start', 'time', 'budget', 'color', 'priority', 'skills', 'brief', 'notes', 'plan', 'newsletter', 'terms'];

customElements.define(componentName, class extends HTMLElement {
    // the form's values: typing updates them, and setting one updates its field
    #model = {};
    #form = null;

    #text(key) {
        return moonsault.localization[moonsault.language][key];
    }

    #render = () => {
        const values = Object.fromEntries(PREVIEW.map((key) => [key, this.#model[key]]));
        this.querySelector('.preview-json').textContent = JSON.stringify(values, null, 2);
    };

    // binds a field to #model[name], starting with the value it has in the HTML
    #bindField(name) {
        const field = this.#form.elements[name];
        const start = field.type === 'checkbox' ? field.checked : field.value;
        bind(this.#model, name, start, field, this.#render);
    }

    // the errors of each field that isn't valid, under it and in a list at the top
    #showErrors() {
        const form = this.#form;
        const list = form.querySelector('.form-errors ul');
        list.replaceChildren();
        for (const old of form.querySelectorAll('.field .error')) {
            old.remove();
        }
        const invalid = [...form.elements].filter((field) => field.willValidate && !field.checkValidity());
        for (const field of form.elements) {
            if (field.willValidate) {
                field.setAttribute('aria-invalid', String(invalid.includes(field)));
            }
        }
        for (const field of invalid) {
            const label = field.closest('label');
            const name = label.querySelector('[data-localize]').textContent;
            const message = document.createElement('small');
            message.className = 'error';
            message.textContent = field.validationMessage;
            label.append(message);
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = '#';
            link.textContent = `${name}: ${field.validationMessage}`;
            link.addEventListener('click', (event) => {
                event.preventDefault();
                field.focus();
            });
            item.append(link);
            list.append(item);
        }
        form.querySelector('.form-errors').hidden = invalid.length === 0;
        return invalid;
    }

    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return;
        }
        const form = this.#form = this.querySelector('form');

        // placeholders from localization.js (data-localize sets text, not attributes)
        for (const field of form.querySelectorAll('[data-placeholder]')) {
            field.placeholder = this.#text(field.dataset.placeholder);
        }

        for (const name of ['name', 'email', 'website', 'phone', 'role', 'team', 'start', 'time', 'budget', 'color', 'notes', 'newsletter', 'terms']) {
            this.#bindField(name);
        }
        bind(this.#model, 'priority', form.elements.priority.value, form.elements.priority, form.querySelector('.priority-value'), this.#render);
        bind(this.#model, 'notesLength', 0, (length) => {
            form.querySelector('.notes-count').textContent = this.#text('notesCount').replace('{count}', length).replace('{max}', form.elements.notes.maxLength);
        });
        form.elements.notes.addEventListener('input', () => {
            this.#model.notesLength = form.elements.notes.value.length;
        });

        // a radio group: every radio button is bound, and the property is the chosen one's value
        bind(this.#model, 'plan', form.elements.plan.value, ...form.querySelectorAll('input[name="plan"]'), this.#render);

        // a multiple select and a file have no single value to bind, so they set it on change
        const skills = () => [...form.elements.skills.selectedOptions].map((option) => option.value);
        bind(this.#model, 'skills', skills(), this.#render);
        bind(this.#model, 'brief', '', this.#render);
        form.elements.skills.addEventListener('change', () => {
            this.#model.skills = skills();
        });
        form.elements.brief.addEventListener('change', () => {
            this.#model.brief = form.elements.brief.files[0]?.name ?? '';
        });

        // once a field has been shown as wrong, it's checked again as it changes
        form.addEventListener('input', (event) => {
            if (event.target.getAttribute('aria-invalid') === 'true') {
                this.#showErrors();
            }
        });

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            form.querySelector('.form-saved').hidden = true;
            const invalid = this.#showErrors();
            if (invalid.length > 0) {
                invalid[0].focus();
                return;
            }
            // nothing is sent: this is a sample
            form.querySelector('.form-saved').hidden = false;
        });

        form.querySelector('.save-draft').addEventListener('click', () => {
            form.querySelector('.form-errors').hidden = true;
            form.querySelector('.form-saved').hidden = false;
        });

        // Reset puts the HTML's values back; then the model follows them
        form.addEventListener('reset', () => {
            setTimeout(() => {
                for (const field of form.elements) {
                    field.removeAttribute('aria-invalid');
                }
                for (const old of form.querySelectorAll('.field .error')) {
                    old.remove();
                }
                form.querySelector('.form-errors').hidden = true;
                form.querySelector('.form-saved').hidden = true;
                for (const name of ['name', 'email', 'website', 'phone', 'role', 'team', 'start', 'time', 'budget', 'color', 'notes', 'priority']) {
                    this.#model[name] = form.elements[name].value;
                }
                this.#model.newsletter = form.elements.newsletter.checked;
                this.#model.terms = form.elements.terms.checked;
                this.#model.plan = form.elements.plan.value;
                this.#model.skills = skills();
                this.#model.brief = '';
                this.#model.notesLength = 0;
            });
        });

        this.#render();
    }
});
