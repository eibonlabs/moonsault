const componentName = 'c-swatches';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { tokenGroups, tokenValue } from '../../tokens.js';

/**
 * <c-swatches data-group="accents">: the theme's custom properties in a group
 * of tokens.js, each with what it looks like and its value now. The values
 * change with light and dark mode, so they're read again on
 * moonsault:themechange. Choosing a swatch copies var(--name).
 */
customElements.define(componentName, class extends HTMLElement {

    // reads every value again (the theme changed, here or in another window)
    #refresh = () => {
        for (const value of this.querySelectorAll('.value')) {
            value.textContent = tokenValue(value.dataset.token);
            value.title = value.textContent;
        }
    };

    // the part of a swatch that shows the token
    #preview(kind, token) {
        const preview = document.createElement('span');
        preview.className = 'preview';
        const variable = `var(${token})`;
        if (kind === 'color' || kind === 'gradient') {
            const fill = document.createElement('span');
            fill.className = 'fill';
            fill.style.background = variable;
            preview.append(fill);
        } else if (kind === 'text') {
            preview.textContent = 'Aa';
            preview.style.color = variable;
            preview.classList.toggle('on-accent', token === '--m-on-accent');
            preview.classList.toggle('on-danger', token === '--m-on-danger');
        } else if (kind === 'shadow' || kind === 'radius') {
            const card = document.createElement('span');
            card.className = 'card';
            card.style[kind === 'shadow' ? 'boxShadow' : 'borderRadius'] = variable;
            preview.append(card);
        } else if (kind === 'space') {
            const bar = document.createElement('span');
            bar.className = 'bar';
            bar.style.width = variable;
            preview.append(bar);
        } else if (kind === 'font-size') {
            const sample = document.createElement('span');
            sample.className = 'sample';
            sample.textContent = 'Aa';
            sample.style.fontSize = variable;
            preview.append(sample);
        }
        return preview;
    }

    #build() {
        const group = tokenGroups[this.dataset.group];
        if (!group) {
            console.error(`<c-swatches>: there's no group "${this.dataset.group}" in tokens.js`);
            return;
        }
        this.dataset.kind = group.kind;
        const list = this.querySelector('.swatches');
        for (const token of group.tokens) {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'swatch';
            const label = document.createElement('span');
            label.className = 'label';
            const name = document.createElement('span');
            name.className = 'name';
            name.textContent = token;
            const value = document.createElement('span');
            value.className = 'value';
            value.dataset.token = token;
            label.append(name, value);
            button.append(this.#preview(group.kind, token), label);
            button.addEventListener('click', () => this.#copy(token));
            item.append(button);
            list.append(item);
        }
        this.#refresh();
    }

    async #copy(token) {
        const status = this.querySelector('.swatches-status');
        const text = `var(${token})`;
        try {
            await navigator.clipboard.writeText(text);
            status.textContent = moonsault.localization[moonsault.language].copied.replace('{text}', text);
        } catch {
            // the clipboard needs a secure address (https, or localhost)
            status.textContent = text;
        }
    }

    connectedCallback() {
        // removed when the swatches leave the page, and added again if they come back
        document.addEventListener('moonsault:themechange', this.#refresh);
        if (!buildComponent(html, css, this)) {
            this.#refresh();
            return;
        }
        this.#build();
    }

    disconnectedCallback() {
        document.removeEventListener('moonsault:themechange', this.#refresh);
    }
});
