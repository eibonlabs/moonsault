const componentName = 'p-messages';

import { buildComponent } from '../../../../lib/moonsault.js';
import { desktop } from '../../../../lib/messages.js';
import html from './html.js';
import css from './css.js';

// the topics this example uses; real apps agree on theirs, e.g. "sensors:selected"
const MESSAGE_TOPIC = 'demo:message';
const WHO_TOPIC = 'demo:who';

// web component
customElements.define(componentName, class extends HTMLElement {

    #stop = [];
    #lastMessage = '';

    // adds a line to the list (textContent: messages are data, never HTML)
    #show(from, text) {
        const item = document.createElement('li');
        const name = document.createElement('span');
        name.className = 'from';
        name.textContent = from;
        item.append(name, text);
        this.querySelector('.messages-list').prepend(item);
    }

    // listen for messages and answer questions while the page is shown
    #listen() {
        this.#stop = [
            desktop.subscribe(MESSAGE_TOPIC, (data, from) => {
                this.#lastMessage = String(data?.text ?? '');
                this.#show(from.app || from.origin, this.#lastMessage);
            }),
            desktop.handle(WHO_TOPIC, () => ({ app: moonsault.currentApp, language: moonsault.language })),
        ];
    }

    async #showStatus() {
        const connected = await desktop.ready;
        if (!this.isConnected) {
            return;
        }
        this.querySelector('.messages-status').textContent = connected
            ? `This app (${moonsault.currentApp}) is in a desktop at ${desktop.origin}. Messages you send go to the other apps that show this page.`
            : this.querySelector('.messages-status').textContent;
        this.querySelector('.messages-form').hidden = !connected;
        this.querySelector('.messages-ask').parentElement.hidden = !connected;
    }

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            // the first time only: the page's own elements keep their listeners when it's moved
            this.querySelector('.messages-form').hidden = true;
            this.querySelector('.messages-ask').parentElement.hidden = true;
            this.#showStatus();

            this.querySelector('.messages-form').addEventListener('submit', (event) => {
                event.preventDefault();
                const input = event.target.elements.text;
                desktop.publish(MESSAGE_TOPIC, { text: input.value });
                this.#show('You', input.value);
                input.value = '';
            });

            this.querySelector('.messages-ask').addEventListener('click', async () => {
                try {
                    const answer = await desktop.request(WHO_TOPIC);
                    this.#show('Answer', `${answer.app} (language: ${answer.language})`);
                } catch (err) {
                    this.#show('No answer', err.message);
                }
            });

            this.querySelector('.messages-rename').addEventListener('click', () => {
                desktop.setTitle(this.#lastMessage ? `${moonsault.currentApp}: ${this.#lastMessage}` : moonsault.currentApp);
            });
        }
        // every connect, also after a move: disconnectedCallback stops the subscriptions
        this.#listen();
    }

    disconnectedCallback() {
        this.#stop.forEach((stop) => stop());
        this.#stop = [];
    }
});
