const componentName = 'c-status-bar';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { store, counts, isRunning, start, pause, text, formatPosition, formatTime } from '../../tracks.js';

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            this.clock = this.querySelector('.clock-time');
            this.cursor = this.querySelector('.cursor-position');
            this.pauseButton = this.querySelector('.pause');
            this.modeButton = this.querySelector('.mode');

            this.pauseButton.addEventListener('click', () => (isRunning() ? pause() : start()));
            this.querySelector('.reset-panels').addEventListener('click', () => moonsault.getComponent('p-operations')?.resetPanels());
            this.querySelector('.home').addEventListener('click', () => moonsault.getComponent('c-globe')?.home());
            this.modeButton.addEventListener('click', () => {
                const globe = moonsault.getComponent('c-globe');
                if (!globe?.widget) {
                    return;
                }
                // the button names the view it switches to
                const to2D = !globe.is2D;
                globe.toggleMode();
                this.modeButton.textContent = text(to2D ? 'view3D' : 'view2D');
            });
        }

        store.addEventListener('tick', this.showCounts);
        store.addEventListener('event', this.showCounts);
        store.addEventListener('running', this.showRunning);
        document.addEventListener('c2-cursor', this.showCursor);
        // the view buttons work once there's a globe
        document.addEventListener('c2-globe-ready', this.enableView);
        clearInterval(this.timer);
        this.timer = setInterval(this.showClock, 1000);
        this.showClock();
        this.showCounts();
        this.showRunning();
    }

    // disconnect component
    disconnectedCallback() {
        queueMicrotask(() => {
            if (!this.isConnected) {
                store.removeEventListener('tick', this.showCounts);
                store.removeEventListener('event', this.showCounts);
                store.removeEventListener('running', this.showRunning);
                document.removeEventListener('c2-cursor', this.showCursor);
                document.removeEventListener('c2-globe-ready', this.enableView);
                clearInterval(this.timer);
            }
        });
    }

    /** Turns on the Home view and 2D map buttons once the globe is ready. */
    enableView = () => {
        this.querySelector('.home').disabled = false;
        this.modeButton.disabled = false;
    };

    /** Shows the time now, in UTC. */
    showClock = () => {
        this.clock.textContent = formatTime(new Date());
    };

    /** Shows how many tracks there are, and how many are on alert or lost. */
    showCounts = () => {
        const count = counts();
        this.querySelector('.count-all').textContent = count.all;
        this.querySelector('.count-alert').textContent = count.alert;
        this.querySelector('.count-lost').textContent = count.lost;
    };

    /** Shows whether the simulation is running, on the pause button and the live indicator. */
    showRunning = () => {
        const running = isRunning();
        this.pauseButton.textContent = text(running ? 'pause' : 'resume');
        this.pauseButton.setAttribute('aria-pressed', String(!running));
        this.querySelector('.live').classList.toggle('paused', !running);
        this.querySelector('.live-text').textContent = text(running ? 'live' : 'paused');
    };

    /**
     * Shows where the pointer is on the globe, or a dash when it's off the globe.
     *
     * @param {CustomEvent} event - The globe's `c2-cursor` event: its detail has `latitude` and `longitude`, or is null.
     */
    showCursor = (event) => {
        this.cursor.textContent = event.detail ? formatPosition(event.detail.latitude, event.detail.longitude) : '—';
    };
});
