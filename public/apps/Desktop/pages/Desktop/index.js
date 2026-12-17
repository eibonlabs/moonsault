const componentName = 'p-desktop';

import { buildComponent } from '../../../../lib/moonsault.js';
import '../../../../lib/windows.js';
import { MessageHub } from '../../../../lib/messages.js';
import '../../components/Launcher/index.js';
import '../../components/Clock/index.js';
import { loadApps } from '../../apps.js';
import { readLayout, saveLayout } from '../../layout.js';
import html from './html.js';
import css from './css.js';

/** Waits this long after the last change before saving the layout (ms). */
const SAVE_DELAY = 300;

// web component
customElements.define(componentName, class extends HTMLElement {

    #desktop = null;
    #hub = null;
    #saveTimer = null;

    /**
     * Opens an app in a window. An app can be open in several windows (the
     * second one's title is "Title (2)", and so on), unless it's a
     * single-instance app (its index.html says
     * `<meta name="moonsault-instances" content="single">`, or its entry in
     * remoteApps in config.js says `instances: 'single'`): then its window
     * comes to the front if it's already open.
     *
     * @param {object} app - From apps.js.
     * @param {object} [options]
     * @param {object} [options.saved] - Where its window was (from layout.js).
     * @returns {HTMLElement} The window.
     */
    openApp(app, { saved = null } = {}) {
        const open = this.#desktop.windows.filter((win) => win.dataset.app === app.id);
        if (app.single && open.length > 0) {
            const front = open.find((win) => win.active) || open.at(-1);
            front.activate();
            return front;
        }
        // the lowest number not used by another window of the app
        const used = new Set(open.map((win) => Number(win.dataset.instance) || 1));
        let instance = 1;
        while (used.has(instance)) {
            instance += 1;
        }
        const size = moonsault.config.windowSize || {};
        const savedGeometry = {};
        for (const key of ['x', 'y', 'width', 'height']) {
            if (Number.isFinite(saved?.geometry?.[key])) {
                savedGeometry[key] = saved.geometry[key];
            }
        }
        const win = this.#desktop.open({
            title: instance === 1 ? app.title : `${app.title} (${instance})`,
            icon: app.icon || undefined,
            url: app.url,
            sandbox: app.sandbox,
            allow: app.allow,
            width: size.width,
            height: size.height,
            ...savedGeometry,
        });
        win.dataset.app = app.id;
        win.dataset.appName = app.name;
        win.dataset.instance = String(instance);
        if (saved?.state === 'maximized') {
            win.maximize();
        } else if (saved?.state === 'minimized') {
            win.minimize();
        }
        this.#scheduleSave();
        return win;
    }

    // an app asked to open another app (desktop.open(name) in messages.js),
    // the same way as choosing it from the launcher
    async #openByName(name) {
        const { apps, error } = await loadApps();
        if (error) {
            return;
        }
        const app = apps.find((candidate) => candidate.name === name);
        if (app) {
            this.openApp(app);
        } else {
            console.warn(`Desktop: an app asked to open "${name}", which isn't one of the apps.`);
        }
    }

    // passes messages between the apps (see the Messages Between Apps wiki page)
    #startMessages() {
        this.#hub = new MessageHub(this.#desktop, { openApp: (name) => this.#openByName(name) });
        // apps can ask which apps they can open
        this.#hub.handle('desktop:apps', async () => (await loadApps()).apps
            .map(({ name, title, description }) => ({ name, title, description })));
        this.#hub.start();
    }

    // opens the windows that were open last time, for apps that are still there
    async #restore() {
        const layout = readLayout();
        if (layout.length === 0) {
            return;
        }
        const { apps, error } = await loadApps();
        if (error) {
            return;
        }
        let active = null;
        for (const entry of layout) {
            const app = apps.find((candidate) => candidate.id === entry.id);
            if (app) {
                const win = this.openApp(app, { saved: entry });
                active = entry.active ? win : active;
            }
        }
        if (active && active.state !== 'minimized') {
            active.activate();
        }
    }

    #save = () => {
        clearTimeout(this.#saveTimer);
        this.#saveTimer = null;
        saveLayout(this.#desktop.windows
            .filter((win) => win.dataset.app)
            .map((win) => ({ id: win.dataset.app, geometry: win.geometry, state: win.state, active: win.active })));
    };

    #scheduleSave = () => {
        if (moonsault.config.rememberWindows === false) {
            return;
        }
        clearTimeout(this.#saveTimer);
        this.#saveTimer = setTimeout(this.#save, SAVE_DELAY);
    };

    // save a change that's still waiting when the page is closed or reloaded
    #saveNow = () => {
        if (this.#saveTimer !== null) {
            this.#save();
        }
    };

    // connect component
    connectedCallback() {
        // added again if the page is moved (disconnectedCallback removes it)
        window.addEventListener('pagehide', this.#saveNow);
        if (!buildComponent(html, css, this)) {
            this.#hub?.start();
            return;
        }
        this.#desktop = this.querySelector('m-desktop');
        this.addEventListener('launch-app', (event) => this.openApp(event.detail.app));
        this.#desktop.addEventListener('m-desktop-change', this.#scheduleSave);
        this.#startMessages();
        if (moonsault.config.rememberWindows !== false) {
            this.#restore();
        }
    }

    disconnectedCallback() {
        this.#saveNow();
        // the page is moved or removed; apps' windows go with it, so stop until it's back
        this.#hub?.stop();
        queueMicrotask(() => {
            if (this.isConnected) {
                this.#hub?.start();
            }
        });
        window.removeEventListener('pagehide', this.#saveNow);
    }
});
