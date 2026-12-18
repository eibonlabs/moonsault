const componentName = 'p-operations';

import { buildComponent } from '../../../../lib/moonsault.js';
import '../../../../lib/windows.js';
import html from './html.js';
import css from './css.js';
import '../../components/Globe/index.js';
import '../../components/StatusBar/index.js';
import '../../components/TrackList/index.js';
import '../../components/TrackDetails/index.js';
import '../../components/Layers/index.js';
import '../../components/EventLog/index.js';
import { start, pause, text } from '../../tracks.js';

// the space around and between the panels, and the width of a column
const MARGIN = 12;
const COLUMN = 330;

// the panels, each a window over the globe, in a grid of two rows on each
// side, leaving the middle for the globe: the list and layers on the left,
// details and events on the right
const PANELS = [
    { element: 'c-track-list', title: 'panelTracks', icon: 'tracks', column: 'left', row: 0 },
    { element: 'c-layers', title: 'panelLayers', icon: 'layers', column: 'left', row: 1 },
    { element: 'c-track-details', title: 'panelDetails', icon: 'details', column: 'right', row: 0 },
    { element: 'c-event-log', title: 'panelEvents', icon: 'events', column: 'right', row: 1 },
];

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (buildComponent(html, css, this)) {
            this.desktop = this.querySelector('m-desktop');
            // after the page has its size, so the panels fit the window area
            requestAnimationFrame(() => {
                if (this.isConnected) {
                    this.openPanels();
                }
            });
        }
        start();
    }

    // disconnect component
    disconnectedCallback() {
        queueMicrotask(() => {
            if (!this.isConnected) {
                pause();
                this.resizes?.disconnect();
            }
        });
    }

    /**
     * Works out where each panel goes in a window area of this desktop's
     * size: the cells of the grid.
     *
     * @returns {object[]} Each panel's x, y, width, and height, in the order of PANELS.
     */
    placements() {
        const width = Math.max(this.desktop.clientWidth, 2 * COLUMN + 3 * MARGIN);
        const height = Math.max(this.desktop.clientHeight, 400);
        const rowHeight = (height - 3 * MARGIN) / 2;
        return PANELS.map((panel) => ({
            x: panel.column === 'left' ? MARGIN : width - MARGIN - COLUMN,
            y: MARGIN + panel.row * (rowHeight + MARGIN),
            width: COLUMN,
            height: rowHeight,
        }));
    }

    /**
     * Puts the panels in their cells. While placing, their changes aren't
     * counted as the user's.
     *
     * @param {object} options
     * @param {boolean} options.animate - Animates the move.
     */
    place({ animate }) {
        const places = this.placements();
        this.placing = true;
        this.panels.forEach((panel, index) => panel.setGeometry(places[index], { animate }));
        this.placing = false;
    }

    /**
     * Opens each panel as a window over the globe, in its cell, and keeps the
     * panels in their cells when the window area changes size, until the user
     * moves or resizes one.
     */
    openPanels() {
        const places = this.placements();
        this.panels = PANELS.map((panel, index) => this.desktop.open({
            title: text(panel.title),
            icon: `${moonsault.currentAppPath}assets/icons/${panel.icon}.svg`,
            content: document.createElement(panel.element),
            // they can be minimized to the taskbar, but not closed
            controls: 'minimize maximize',
            ...places[index],
        }));
        // the first window is the one in front at the start
        this.panels[0]?.activate();

        // the panels keep their cells when the window area changes size,
        // until one of them is moved or resized (or the windows are
        // arranged from the taskbar); Reset panels puts them back
        this.following = true;
        this.desktop.addEventListener('m-window-change', (event) => {
            if (event.detail.property === 'geometry' && !this.placing && this.panels.includes(event.target)) {
                this.following = false;
            }
        });
        this.resizes = new ResizeObserver(() => {
            if (this.following) {
                this.place({ animate: false });
            }
        });
        this.resizes.observe(this.desktop);
    }

    /**
     * Puts every panel back where it started: shown, not maximized, and
     * moved and sized to fit the window area as it is now, with the first
     * panel in front.
     */
    resetPanels() {
        if (!this.panels) {
            return;
        }
        this.panels.forEach((panel) => {
            if (panel.state !== 'normal') {
                panel.restore();
            }
        });
        this.place({ animate: true });
        this.following = true;
        // the same order as at the start, with the first panel in front
        [...this.panels].reverse().forEach((panel) => panel.activate());
    }
});
