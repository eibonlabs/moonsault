const componentName = 'c-globe';

import { buildComponent } from '../../../../lib/moonsault.js';
import html from './html.js';
import css from './css.js';
import { store, AREAS, tracks, selected, select, layers, text } from '../../tracks.js';

/**
 * Adds a stylesheet to the page once, and waits for it to load (or fail).
 *
 * @param {string} href - The stylesheet's URL.
 * @returns {Promise<void>}
 */
const addStylesheet = (href) => new Promise((resolve) => {
    if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) {
        resolve();
        return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.appendChild(link);
});

/**
 * Tells whether WebAssembly can be compiled. Cesium compiles WebAssembly as
 * it starts, which a Content Security Policy allows only with
 * 'wasm-unsafe-eval'. Compiling the smallest module there is (its 8-byte
 * header) shows whether it's allowed, before loading Cesium.
 *
 * @returns {boolean} True if it's allowed.
 */
const webAssemblyAllowed = () => {
    try {
        new WebAssembly.Module(new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]));
        return true;
    } catch {
        return false;
    }
};

/**
 * Loads Cesium (assets/lib/cesium) and its stylesheet. It's large, so it's
 * loaded when the globe is first shown, not when the app starts.
 *
 * @returns {Promise<object>} The Cesium module. Rejects if WebAssembly isn't allowed.
 */
const loadCesium = async () => {
    if (!webAssemblyAllowed()) {
        throw new Error(text('noWebAssembly'));
    }
    const Cesium = await import('../../assets/lib/cesium/index.js');
    await addStylesheet(Cesium.buildModuleUrl('Widgets/widgets.css'));
    return Cesium;
};

/**
 * Reads one of the theme's colours (assets/css/theme.css); read again when
 * the theme changes.
 *
 * @param {string} name - The custom property, e.g. "--m-accent".
 * @returns {string} Its value.
 */
const themeColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const KIND_COLORS = { air: '--m-accent', sea: '--m-teal', ground: '--m-violet' };

const ICON_SIZE = 44; // drawn at twice the size shown, for sharp edges

/**
 * Draws a track's symbol on a canvas: an arrow for aircraft, a diamond for
 * ships, a square for ground units. (A canvas, not an image file or data:
 * URL, so it works under a strict Content Security Policy.)
 *
 * @param {string} kind - The track's kind: air, sea, or ground.
 * @param {string} status - The track's status: ok, alert, or lost.
 * @param {boolean} isSelected - Whether the track is selected.
 * @returns {HTMLCanvasElement} The symbol.
 */
const drawIcon = (kind, status, isSelected) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = ICON_SIZE;
    const context = canvas.getContext('2d');
    const middle = ICON_SIZE / 2;
    const fill = status === 'lost' ? themeColor('--m-text-faint') : themeColor(KIND_COLORS[kind]);
    if (isSelected || status === 'alert') {
        context.beginPath();
        context.arc(middle, middle, middle - 3, 0, Math.PI * 2);
        context.lineWidth = 4;
        context.strokeStyle = isSelected ? '#ffffff' : themeColor('--m-warning');
        context.stroke();
    }
    context.beginPath();
    if (kind === 'air') {
        context.moveTo(middle, 7);
        context.lineTo(middle + 12, middle + 14);
        context.lineTo(middle, middle + 7);
        context.lineTo(middle - 12, middle + 14);
    } else if (kind === 'sea') {
        context.moveTo(middle, 9);
        context.lineTo(middle + 13, middle);
        context.lineTo(middle, middle + 13);
        context.lineTo(middle - 13, middle);
    } else {
        context.rect(middle - 10, middle - 10, 20, 20);
    }
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    context.lineWidth = 2.5;
    context.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    context.stroke();
    if (status === 'lost') {
        // a line through it: no contact
        context.beginPath();
        context.moveTo(9, ICON_SIZE - 9);
        context.lineTo(ICON_SIZE - 9, 9);
        context.lineWidth = 4;
        context.strokeStyle = themeColor('--m-danger');
        context.stroke();
    }
    return canvas;
};

const FEET = 0.3048;

// web component
customElements.define(componentName, class extends HTMLElement {

    // connect component
    connectedCallback() {
        if (!buildComponent(html, css, this)) {
            return; // moved in the page: the globe is still there
        }
        this.icons = new Map(); // symbols and trail colours, by kind and state
        this.iconVersion = 1;
        this.parts = new Map(); // track id -> { billboard, label, trail }
        store.addEventListener('tick', this.update);
        store.addEventListener('select', this.onSelect);
        store.addEventListener('layers', this.update);
        document.addEventListener('moonsault:themechange', this.onThemeChange);
        this.start();
    }

    // disconnect component
    disconnectedCallback() {
        // moving the component disconnects and connects it straight away, so
        // wait a moment; if it's really gone, free the globe (and its WebGL context)
        queueMicrotask(() => {
            if (this.isConnected) {
                return;
            }
            store.removeEventListener('tick', this.update);
            store.removeEventListener('select', this.onSelect);
            store.removeEventListener('layers', this.update);
            document.removeEventListener('moonsault:themechange', this.onThemeChange);
            this.handler?.destroy();
            this.widget?.destroy();
            this.widget = null;
        });
    }

    /**
     * Loads Cesium and makes the globe, with its areas, tracks, and click and
     * pointer handlers, then fires a bubbling `c2-globe-ready` event. If
     * Cesium can't load (no WebGL, or the Content Security Policy doesn't
     * allow it), shows a message instead.
     *
     * @returns {Promise<void>}
     */
    async start() {
        try {
            this.Cesium = await loadCesium();
            if (!this.isConnected) {
                return;
            }
            const Cesium = this.Cesium;
            this.widget = new Cesium.CesiumWidget(this.querySelector('.viewer'), {
                // imagery that comes with Cesium, so nothing is loaded from the internet
                baseLayer: Cesium.ImageryLayer.fromProviderAsync(
                    Cesium.TileMapServiceImageryProvider.fromUrl(Cesium.buildModuleUrl('Assets/Textures/NaturalEarthII'))),
            });
        } catch (error) {
            // no WebGL, or Cesium couldn't load (for example under a policy
            // without 'wasm-unsafe-eval'): the panels still work without it
            console.error(error);
            const message = this.querySelector('.globe-message');
            message.textContent = text('globeUnavailable', { reason: error.message });
            message.hidden = false;
            return;
        }
        const { Cesium, widget } = this;
        const scene = widget.scene;
        this.areaLabels = scene.primitives.add(new Cesium.LabelCollection());
        this.trails = scene.primitives.add(new Cesium.PolylineCollection());
        this.billboards = scene.primitives.add(new Cesium.BillboardCollection({ scene }));
        this.labels = scene.primitives.add(new Cesium.LabelCollection());
        this.drawAreas();
        this.home(0);

        this.handler = new Cesium.ScreenSpaceEventHandler(scene.canvas);
        this.handler.setInputAction(({ position }) => {
            const trackId = scene.pick(position)?.id?.trackId;
            if (trackId) {
                select(trackId);
            }
        }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
        this.handler.setInputAction(({ endPosition }) => {
            scene.canvas.style.cursor = scene.pick(endPosition)?.id?.trackId ? 'pointer' : '';
            const point = widget.camera.pickEllipsoid(endPosition, scene.globe.ellipsoid);
            const place = point && Cesium.Cartographic.fromCartesian(point);
            // the status bar shows where the pointer is
            this.dispatchEvent(new CustomEvent('c2-cursor', {
                bubbles: true,
                detail: place ? { latitude: Cesium.Math.toDegrees(place.latitude), longitude: Cesium.Math.toDegrees(place.longitude) } : null,
            }));
        }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
        this.update();
        this.dispatchEvent(new CustomEvent('c2-globe-ready', { bubbles: true }));
    }

    /**
     * Looks at the area from config.js (home, or home2D on the flat map).
     *
     * @param {number} [seconds=1.5] - How long the flight takes.
     */
    home(seconds = 1.5) {
        if (!this.widget) {
            return;
        }
        const { Cesium } = this;
        if (this.is2D) {
            const { longitude, latitude, height } = moonsault.config.home2D;
            this.widget.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, height), duration: seconds });
            return;
        }
        const { longitude, latitude, height, pitch } = moonsault.config.home;
        this.widget.camera.flyTo({
            destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, height),
            orientation: { heading: 0, pitch: Cesium.Math.toRadians(pitch), roll: 0 },
            duration: seconds,
        });
    }

    /** Switches between the 3D globe and a flat 2D map. */
    toggleMode() {
        if (!this.widget) {
            return;
        }
        const { scene } = this.widget;
        // when the change is done, look at the area again
        const removeListener = scene.morphComplete.addEventListener(() => {
            removeListener();
            this.home(0.8);
        });
        if (this.is2D) {
            scene.morphTo3D(1);
        } else {
            scene.morphTo2D(1);
        }
    }

    /** True while the flat map is shown. */
    get is2D() {
        return this.widget?.scene.mode === this.Cesium?.SceneMode.SCENE2D;
    }

    /** Flies to the selected track. */
    flyToSelected() {
        const track = selected();
        if (!this.widget || !track) {
            return;
        }
        const { Cesium } = this;
        const position = Cesium.Cartesian3.fromDegrees(track.longitude, track.latitude, track.altitude * FEET);
        this.widget.camera.flyToBoundingSphere(new Cesium.BoundingSphere(position, 4000), {
            offset: new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-55), 550000),
            duration: 1.5,
        });
    }

    /** Shows the new selection on the globe and flies to the selected track. */
    onSelect = () => {
        this.update();
        this.flyToSelected();
    };

    /** Draws the symbols, trails, and areas again in the new theme's colours. */
    onThemeChange = () => {
        this.icons.clear();
        this.iconVersion += 1; // the symbols are drawn again in the new colours
        if (this.widget) {
            this.drawAreas();
            this.update();
        }
    };

    /**
     * Gives the material for a trail in its kind's colour, made once (and
     * again when the theme changes).
     *
     * @param {string} kind - The track's kind: air, sea, or ground.
     * @returns {object} The Cesium material.
     */
    trailMaterial(kind) {
        if (!this.icons.has(kind)) {
            this.icons.set(kind, this.Cesium.Material.fromType('Color', {
                color: this.Cesium.Color.fromCssColorString(themeColor(KIND_COLORS[kind])).withAlpha(0.55),
            }));
        }
        return this.icons.get(kind);
    }

    /**
     * Gives a track's symbol, drawn once for each kind, status, and selection
     * (and again when the theme changes).
     *
     * @param {string} kind - The track's kind: air, sea, or ground.
     * @param {string} status - The track's status: ok, alert, or lost.
     * @param {boolean} isSelected - Whether the track is selected.
     * @returns {HTMLCanvasElement} The symbol.
     */
    icon(kind, status, isSelected) {
        const key = `${kind} ${status} ${isSelected}`;
        if (!this.icons.has(key)) {
            this.icons.set(key, drawIcon(kind, status, isSelected));
        }
        return this.icons.get(key);
    }

    /**
     * Draws the areas of interest, each with a tinted fill, a dashed edge, and
     * a name, in place of any drawn before (e.g. in the old theme's colours).
     */
    drawAreas() {
        const { Cesium, widget } = this;
        const color = Cesium.Color.fromCssColorString(themeColor('--m-warning'));
        if (this.areaFills) {
            widget.scene.primitives.remove(this.areaFills);
            widget.scene.primitives.remove(this.areaEdges);
        }
        this.areaLabels.removeAll();
        this.areaFills = widget.scene.primitives.add(new Cesium.Primitive({
            geometryInstances: AREAS.map((area) => new Cesium.GeometryInstance({
                geometry: new Cesium.PolygonGeometry({
                    polygonHierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(area.corners.flat())),
                }),
                attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(color.withAlpha(0.16)) },
            })),
            appearance: new Cesium.PerInstanceColorAppearance({ flat: true, translucent: true }),
            asynchronous: false, // made here, without web workers
        }));
        this.areaEdges = widget.scene.primitives.add(new Cesium.PolylineCollection());
        for (const area of AREAS) {
            this.areaEdges.add({
                positions: Cesium.Cartesian3.fromDegreesArray([...area.corners, area.corners[0]].flat()),
                width: 2,
                material: Cesium.Material.fromType('PolylineDash', { color: color.withAlpha(0.9), dashLength: 12 }),
            });
            const [longitude, latitude] = area.corners.reduce(([x, y], [cx, cy]) => [x + cx / area.corners.length, y + cy / area.corners.length], [0, 0]);
            this.areaLabels.add({
                position: Cesium.Cartesian3.fromDegrees(longitude, latitude),
                text: text(area.nameKey).toUpperCase(),
                font: '600 12px system-ui, sans-serif',
                fillColor: color,
                outlineColor: Cesium.Color.BLACK.withAlpha(0.7),
                outlineWidth: 3,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                disableDepthTestDistance: Number.POSITIVE_INFINITY,
            });
        }
        this.refreshLayers();
    }

    /**
     * Shows or hides the areas of interest, as chosen in the layers.
     */
    refreshLayers() {
        const shown = layers().areas;
        this.areaFills.show = shown;
        this.areaEdges.show = shown;
        this.areaLabels.show = shown;
    }

    /** Puts each track's symbol, name, and trail where the track is now, as the layers and the selection say. */
    update = () => {
        if (!this.widget) {
            return;
        }
        const { Cesium } = this;
        const shown = layers();
        const selectedId = selected()?.id;
        this.refreshLayers();
        for (const track of tracks()) {
            const position = Cesium.Cartesian3.fromDegrees(track.longitude, track.latitude, track.altitude * FEET);
            let part = this.parts.get(track.id);
            if (!part) {
                part = {
                    billboard: this.billboards.add({ id: { trackId: track.id }, disableDepthTestDistance: Number.POSITIVE_INFINITY, width: ICON_SIZE / 2, height: ICON_SIZE / 2 }),
                    label: this.labels.add({
                        id: { trackId: track.id },
                        text: track.name,
                        font: '600 12px system-ui, sans-serif',
                        fillColor: Cesium.Color.WHITE,
                        outlineColor: Cesium.Color.BLACK.withAlpha(0.8),
                        outlineWidth: 3,
                        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                        pixelOffset: new Cesium.Cartesian2(16, 0),
                        horizontalOrigin: Cesium.HorizontalOrigin.LEFT,
                        verticalOrigin: Cesium.VerticalOrigin.CENTER,
                        disableDepthTestDistance: Number.POSITIVE_INFINITY,
                    }),
                    trail: this.trails.add({ width: 2 }),
                };
                this.parts.set(track.id, part);
            }
            const isSelected = track.id === selectedId;
            const visible = shown[track.kind];
            const { billboard, label, trail } = part;
            billboard.position = position;
            // a new image only when the symbol changes: each one is added to Cesium's texture
            const iconKey = `${track.kind} ${track.status} ${isSelected} ${this.iconVersion}`;
            if (part.iconKey !== iconKey) {
                part.iconKey = iconKey;
                billboard.setImage(iconKey, this.icon(track.kind, track.status, isSelected));
            }
            billboard.show = visible;
            // aircraft point the way they're flying: rotated from north
            if (track.kind === 'air') {
                const north = Cesium.Matrix4.getColumn(Cesium.Transforms.eastNorthUpToFixedFrame(position), 1, new Cesium.Cartesian4());
                billboard.alignedAxis = Cesium.Cartesian3.fromCartesian4(north);
                billboard.rotation = -Cesium.Math.toRadians(track.heading);
            }
            label.position = position;
            label.show = visible && (shown.labels || isSelected);
            label.fillColor = isSelected ? Cesium.Color.fromCssColorString(themeColor('--m-warning')) : Cesium.Color.WHITE;
            trail.show = visible && shown.trails && track.trail.length > 1;
            if (track.trail.length > 1) {
                trail.positions = track.trail.map(([longitude, latitude, altitude]) => Cesium.Cartesian3.fromDegrees(longitude, latitude, altitude * FEET));
                trail.material = this.trailMaterial(track.kind);
            }
        }
    };
});
