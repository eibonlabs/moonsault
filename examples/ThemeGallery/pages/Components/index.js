const componentName = 'p-components';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';

// sample rows for the table; status is a key in localization.js
const PROJECTS = [
    { name: 'Aurora', owner: 'Ana Ruiz', status: 'statusActive', progress: 72 },
    { name: 'Borealis', owner: 'Sam Okafor', status: 'statusReview', progress: 45 },
    { name: 'Meridian', owner: 'Lee Chen', status: 'statusBlocked', progress: 18 },
    { name: 'Polaris', owner: 'Priya Nair', status: 'statusActive', progress: 96 },
    { name: 'Zenith', owner: 'Jo Becker', status: 'badgeDraft', progress: 5 }
];

const BADGES = { statusActive: 'success', statusReview: 'warning', statusBlocked: 'danger', badgeDraft: '' };

customElements.define(componentName, class extends HTMLElement {
    #sort = { key: 'name', ascending: true };

    #text(key) {
        return moonsault.localization[moonsault.language][key];
    }

    // the table's rows, sorted
    #renderTable = () => {
        const { key, ascending } = this.#sort;
        const value = (project) => (key === 'status' ? this.#text(project.status) : project[key]);
        const rows = [...PROJECTS].sort((a, b) => {
            const order = typeof value(a) === 'number' ? value(a) - value(b) : String(value(a)).localeCompare(value(b));
            return ascending ? order : -order;
        });
        const body = this.querySelector('tbody');
        body.replaceChildren(...rows.map((project) => {
            const row = document.createElement('tr');
            const cell = (content, className) => {
                const td = document.createElement('td');
                if (className) {
                    td.className = className;
                }
                td.append(...content);
                row.append(td);
            };
            const name = document.createElement('strong');
            name.textContent = project.name;
            const badge = document.createElement('span');
            badge.className = `badge ${BADGES[project.status]}`.trim();
            badge.textContent = this.#text(project.status);
            const percent = document.createElement('span');
            percent.className = 'percent';
            percent.textContent = `${project.progress}%`;
            const bar = document.createElement('progress');
            bar.max = 100;
            bar.value = project.progress;
            bar.textContent = percent.textContent;
            cell([name]);
            cell([project.owner]);
            cell([badge]);
            cell([percent, bar], 'number');
            return row;
        }));
        for (const heading of this.querySelectorAll('thead th')) {
            const sorted = heading.querySelector('.sort').dataset.sort === key;
            if (sorted) {
                heading.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
            } else {
                heading.removeAttribute('aria-sort');
            }
        }
    };

    connectedCallback() {
        document.addEventListener('moonsault:languagechange', this.#renderTable);
        if (!buildComponent(html, css, this)) {
            this.#renderTable();
            return;
        }

        for (const button of this.querySelectorAll('.sort')) {
            button.addEventListener('click', () => {
                const key = button.dataset.sort;
                this.#sort = { key, ascending: this.#sort.key === key ? !this.#sort.ascending : true };
                this.#renderTable();
            });
        }
        this.#renderTable();

        // a dialog with a form: its button's value is the dialog's returnValue
        const dialog = this.querySelector('dialog');
        const result = this.querySelector('.dialog-result');
        this.querySelector('.open-dialog').addEventListener('click', () => {
            dialog.returnValue = '';
            dialog.showModal();
        });
        dialog.addEventListener('close', () => {
            result.textContent = this.#text(dialog.returnValue === 'delete' ? 'dialogDeleted' : 'dialogKept');
        });

        this.querySelector('.empty button').addEventListener('click', () => {
            moonsault.navigate('#/forms');
        });
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:languagechange', this.#renderTable);
    }
});
