/**
 * @module create/create/theme-editor
 * @description The live theme editor in moonsault create (`/create`): lets
 * users inspect any theme in light and dark mode, tweak `--m-*` custom
 * properties with live preview and contrast checking, save changes to
 * user-created themes, or save any edited palette as a new theme (built-in
 * themes cannot be overwritten).
 */

/** Token groups shown in the editor, matching ThemeGallery's categories. */
const TOKEN_GROUPS = [
    {
        id: 'surfaces',
        title: 'Surfaces & Borders',
        mode: 'colour',
        tokens: ['--m-bg', '--m-surface', '--m-surface-raised', '--m-surface-sunken', '--m-hover', '--m-border', '--m-border-strong'],
    },
    {
        id: 'text',
        title: 'Text',
        mode: 'colour',
        tokens: ['--m-text', '--m-text-muted', '--m-text-faint', '--m-on-accent', '--m-on-danger'],
    },
    {
        id: 'accents',
        title: 'Accent & Highlights',
        mode: 'colour',
        tokens: ['--m-accent', '--m-accent-hover', '--m-accent-soft', '--m-teal', '--m-teal-soft', '--m-violet', '--m-violet-soft', '--m-focus', '--m-selection'],
    },
    {
        id: 'states',
        title: 'Status',
        mode: 'colour',
        tokens: ['--m-danger', '--m-danger-soft', '--m-success', '--m-success-soft', '--m-warning', '--m-warning-soft'],
    },
    {
        id: 'gradients',
        title: 'Gradients & Backdrop',
        mode: 'colour',
        tokens: ['--m-gradient-raised', '--m-gradient-accent', '--m-gradient-accent-hover', '--m-gradient-bar', '--m-backdrop'],
    },
    {
        id: 'shadows',
        title: 'Shadows',
        mode: 'colour',
        tokens: ['--m-shadow-sm', '--m-shadow', '--m-shadow-lg', '--m-selected-shadow'],
    },
    {
        id: 'shapes',
        title: 'Shapes & Type (both modes)',
        mode: 'shared',
        tokens: [
            '--m-radius-sm', '--m-radius', '--m-radius-lg', '--m-control-height',
            '--m-font', '--m-font-mono', '--m-font-weight-strong',
            '--m-font-size-sm', '--m-font-size', '--m-font-size-lg', '--m-font-size-xl', '--m-font-size-2xl',
            '--m-line-height', '--m-selected-background', '--m-duration', '--m-ease',
        ],
    },
    {
        id: 'spacing',
        title: 'Spacing (both modes)',
        mode: 'shared',
        tokens: ['--m-space-1', '--m-space-2', '--m-space-3', '--m-space-4', '--m-space-5', '--m-space-6'],
    },
];

/**
 * Normalizes a `#rgb` or `#rrggbb` colour to `#rrggbb` for `<input type="color">`.
 *
 * @param {string} value - CSS colour value.
 * @returns {string|null} Six-digit hex colour, or `null` if not a solid hex colour.
 */
const toHexColor = (value) => {
    const trimmed = (value || '').trim();
    const short = /^#([0-9a-f]{3})$/i.exec(trimmed);
    if (short) {
        return `#${[...short[1]].map((ch) => ch + ch).join('').toLowerCase()}`;
    }
    const full = /^#([0-9a-f]{6})$/i.exec(trimmed);
    return full ? `#${full[1].toLowerCase()}` : null;
};

/**
 * Creates a DOM element with optional class name and text content.
 *
 * @param {string} tag - HTML tag name.
 * @param {string} [className] - CSS class name(s).
 * @param {string} [text] - Text content.
 * @returns {HTMLElement}
 */
const el = (tag, className = '', text = '') => {
    const node = document.createElement(tag);
    if (className) {
        node.className = className;
    }
    if (text) {
        node.textContent = text;
    }
    return node;
};

/**
 * Builds the live Theme Gallery-style preview card inside the editor.
 *
 * @returns {HTMLElement}
 */
const buildPreviewCanvas = () => {
    const canvas = el('div', 'te-preview-canvas');

    const backdrop = el('div', 'te-preview-backdrop');
    backdrop.append(el('span', 'te-preview-kicker', 'Desktop backdrop & surfaces'));

    const surface = el('div', 'te-preview-surface');
    const header = el('div', 'te-preview-header');
    header.append(el('h4', '', 'Sample Application'), el('span', 'te-badge te-badge-accent', 'Active'));
    surface.append(header);
    surface.append(el('p', 'te-muted', 'Body text, muted hints, and faint captions update live as you edit.'));
    surface.append(el('p', 'te-faint', 'Faint caption text on surface'));

    const buttons = el('div', 'te-preview-row');
    const primaryBtn = el('button', 'primary', 'Primary');
    primaryBtn.type = 'button';
    const defaultBtn = el('button', '', 'Secondary');
    defaultBtn.type = 'button';
    const dangerBtn = el('button', 'danger', 'Danger');
    dangerBtn.type = 'button';
    const quietBtn = el('button', 'quiet', 'Quiet');
    quietBtn.type = 'button';
    buttons.append(primaryBtn, defaultBtn, dangerBtn, quietBtn);
    surface.append(buttons);

    const formRow = el('div', 'te-preview-row te-preview-form');
    const input = document.createElement('input');
    input.type = 'text';
    input.value = 'Editable field';
    input.setAttribute('aria-label', 'Sample text field');
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Sample select');
    for (const label of ['Option A', 'Option B']) {
        const opt = document.createElement('option');
        opt.textContent = label;
        select.append(opt);
    }
    formRow.append(input, select);
    surface.append(formRow);

    const badges = el('div', 'te-preview-row');
    for (const [cls, label] of [['accent', 'Accent'], ['teal', 'Teal'], ['violet', 'Violet'], ['success', 'Success'], ['warning', 'Warning'], ['danger', 'Danger']]) {
        badges.append(el('span', `te-badge te-badge-${cls}`, label));
    }
    surface.append(badges);

    const raised = el('div', 'te-preview-raised');
    raised.append(el('strong', '', 'Raised panel'), el('span', 'te-muted', 'Shadow, border, and radius'));
    const sunken = el('div', 'te-preview-sunken');
    sunken.append(el('span', '', 'Sunken well'));
    surface.append(raised, sunken);

    backdrop.append(surface);
    canvas.append(backdrop);
    return canvas;
};

/**
 * Mounts and manages the Theme Editor inside `#theme-editor`.
 *
 * @param {object} options
 * @param {HTMLElement} options.container - The `#theme-editor` section element.
 * @param {Function} options.askNewTheme - Prompts for `{ name, base }` or a new theme name: `askNewTheme(baseTheme) => Promise<string|null>`.
 * @param {Function} options.showResult - Shows a save/create result dialog: `showResult(response, okTitle, errTitle) => Promise<void>`.
 * @param {Function} options.onThemesChanged - Callback invoked after saving or creating a theme.
 * @param {Function} options.onClose - Callback invoked when the user closes the editor.
 * @returns {{open: Function}} Controller with `open(themeName)`.
 */
const createThemeEditor = ({ container, askNewTheme, showResult, onThemesChanged, onClose }) => {
    const titleEl = container.querySelector('#theme-editor-title');
    const badgeEl = container.querySelector('#theme-editor-badge');
    const modeLightBtn = container.querySelector('#te-mode-light');
    const modeDarkBtn = container.querySelector('#te-mode-dark');
    const saveBtn = container.querySelector('#te-save');
    const saveAsBtn = container.querySelector('#te-save-as');
    const resetBtn = container.querySelector('#te-reset');
    const closeBtn = container.querySelector('#te-close');
    const contrastEl = container.querySelector('#te-contrast');
    const previewMount = container.querySelector('#te-preview-mount');
    const controlsMount = container.querySelector('#te-controls-mount');

    const previewCanvas = buildPreviewCanvas();
    previewMount.replaceChildren(previewCanvas);

    let state = null;
    let activeMode = 'light';
    let checkTimer = null;

    /** Applies the current `state` and `activeMode` to the preview canvas. */
    const applyPreview = () => {
        if (!state) {
            return;
        }
        previewCanvas.setAttribute('data-mode', activeMode);
        previewCanvas.style.colorScheme = activeMode;
        const modeValues = activeMode === 'dark' ? state.dark : state.light;
        for (const [key, value] of Object.entries(state.shared)) {
            previewCanvas.style.setProperty(key, value);
        }
        for (const [key, value] of Object.entries(modeValues)) {
            if (key !== 'color-scheme') {
                previewCanvas.style.setProperty(key, value);
            }
        }
    };

    /** Runs live contrast validation against `/create/api/themes/check`. */
    const scheduleContrastCheck = () => {
        clearTimeout(checkTimer);
        checkTimer = setTimeout(async () => {
            if (!state) {
                return;
            }
            try {
                const res = await fetch('/create/api/themes/check', {
                    method: 'post',
                    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
                    body: JSON.stringify({ shared: state.shared, light: state.light, dark: state.dark }),
                });
                const data = await res.json();
                const warnings = data.warnings || [];
                if (warnings.length === 0) {
                    contrastEl.className = 'te-contrast ok';
                    contrastEl.textContent = 'Contrast checks pass in both light and dark mode.';
                } else {
                    contrastEl.className = 'te-contrast warning';
                    const list = el('ul', 'te-contrast-list');
                    for (const msg of warnings) {
                        list.append(el('li', '', msg));
                    }
                    contrastEl.replaceChildren(
                        el('strong', '', `${warnings.length} contrast warning(s):`),
                        list,
                    );
                }
            } catch {
                // ignore transient errors during live typing
            }
        }, 150);
    };

    /** Renders the token control groups for the current `activeMode`. */
    const renderControls = () => {
        if (!state) {
            return;
        }
        const fragment = document.createDocumentFragment();
        for (const group of TOKEN_GROUPS) {
            const details = el('details', 'te-group');
            if (group.id === 'surfaces' || group.id === 'accents' || group.id === 'text') {
                details.open = true;
            }
            details.append(el('summary', '', group.title));
            const list = el('div', 'te-token-list');
            const bucket = group.mode === 'shared' ? state.shared : (activeMode === 'dark' ? state.dark : state.light);
            for (const token of group.tokens) {
                if (!(token in bucket)) {
                    continue;
                }
                const row = el('div', 'te-token-row');
                const inputId = `te-token-${group.id}-${token.replace(/^--/, '')}`;
                const label = el('label', 'te-token-name', token.replace(/^--m-/, ''));
                label.htmlFor = inputId;
                label.title = token;
                const inputs = el('div', 'te-token-inputs');
                const textInput = document.createElement('input');
                textInput.id = inputId;
                textInput.type = 'text';
                textInput.value = bucket[token] ?? '';
                textInput.setAttribute('aria-label', `${token} (${group.mode === 'shared' ? 'both modes' : activeMode})`);

                const hex = toHexColor(textInput.value);
                let colorInput = null;
                if (hex || group.mode === 'colour') {
                    colorInput = document.createElement('input');
                    colorInput.type = 'color';
                    colorInput.value = hex || '#000000';
                    colorInput.disabled = !hex;
                    colorInput.title = hex ? 'Pick a colour' : 'Non-hex CSS value (edit text)';
                    colorInput.setAttribute('aria-label', `${token} colour picker`);
                    colorInput.addEventListener('input', () => {
                        textInput.value = colorInput.value;
                        bucket[token] = colorInput.value;
                        applyPreview();
                        scheduleContrastCheck();
                    });
                    inputs.append(colorInput);
                }

                textInput.addEventListener('input', () => {
                    bucket[token] = textInput.value;
                    if (colorInput) {
                        const updatedHex = toHexColor(textInput.value);
                        if (updatedHex) {
                            colorInput.value = updatedHex;
                            colorInput.disabled = false;
                        } else {
                            colorInput.disabled = true;
                        }
                    }
                    applyPreview();
                    scheduleContrastCheck();
                });

                inputs.append(textInput);
                row.append(label, inputs);
                list.append(row);
            }
            details.append(list);
            fragment.append(details);
        }
        controlsMount.replaceChildren(fragment);
    };

    /** Updates header text, mode buttons, and Save availability. */
    const updateHeader = () => {
        if (!state) {
            return;
        }
        const label = typeof state.label === 'string' ? state.label : Object.values(state.label)[0];
        titleEl.textContent = `${label} (${state.name})`;
        badgeEl.textContent = state.editable ? 'Custom theme' : 'Built-in (read-only)';
        badgeEl.className = `badge ${state.editable ? 'accent' : ''}`;
        saveBtn.hidden = !state.editable;
        modeLightBtn.setAttribute('aria-pressed', String(activeMode === 'light'));
        modeDarkBtn.setAttribute('aria-pressed', String(activeMode === 'dark'));
    };

    modeLightBtn.addEventListener('click', () => {
        activeMode = 'light';
        updateHeader();
        applyPreview();
        renderControls();
    });

    modeDarkBtn.addEventListener('click', () => {
        activeMode = 'dark';
        updateHeader();
        applyPreview();
        renderControls();
    });

    resetBtn.addEventListener('click', () => {
        if (!state) {
            return;
        }
        state.shared = { ...state.initial.shared };
        state.light = { ...state.initial.light };
        state.dark = { ...state.initial.dark };
        applyPreview();
        renderControls();
        scheduleContrastCheck();
    });

    closeBtn.addEventListener('click', () => {
        container.hidden = true;
        onClose();
    });

    saveBtn.addEventListener('click', async () => {
        if (!state || !state.editable) {
            return;
        }
        try {
            const res = await fetch(`/create/api/themes/${encodeURIComponent(state.name)}`, {
                method: 'put',
                headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
                body: JSON.stringify({ shared: state.shared, light: state.light, dark: state.dark }),
            });
            const data = await res.json();
            await showResult(data, 'Theme saved', 'The theme wasn\'t saved');
            if (data.status === 200) {
                state.initial = {
                    shared: { ...state.shared },
                    light: { ...state.light },
                    dark: { ...state.dark },
                };
                onThemesChanged();
            }
        } catch {
            await showResult({ status: 'error', message: 'Could not reach the development server.' }, '', 'The theme wasn\'t saved');
        }
    });

    saveAsBtn.addEventListener('click', async () => {
        if (!state) {
            return;
        }
        const name = await askNewTheme(state.name);
        if (!name) {
            return;
        }
        try {
            const res = await fetch('/create/api/themes', {
                method: 'post',
                headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    base: state.name,
                    values: { shared: state.shared, light: state.light, dark: state.dark },
                }),
            });
            const data = await res.json();
            await showResult(data, 'Theme created', 'The theme wasn\'t created');
            if (data.status === 200 && data.data?.name) {
                await onThemesChanged();
                await open(data.data.name);
            }
        } catch {
            await showResult({ status: 'error', message: 'Could not reach the development server.' }, '', 'The theme wasn\'t created');
        }
    });

    /**
     * Loads a theme from `/create/api/themes/:name` and opens it in the editor.
     *
     * @param {string} themeName - Kebab-case theme name (e.g. `default`, `slate`).
     * @returns {Promise<void>}
     */
    const open = async (themeName) => {
        let res;
        let data;
        try {
            res = await fetch(`/create/api/themes/${encodeURIComponent(themeName)}`, { cache: 'no-store' });
            data = await res.json();
        } catch {
            await showResult({ status: 'error', message: 'Could not load theme.' }, '', 'Theme error');
            return;
        }
        if (!res.ok) {
            await showResult({ status: 'error', message: data.message || 'Could not load theme.' }, '', 'Theme error');
            return;
        }
        state = {
            name: data.name,
            label: data.label,
            editable: Boolean(data.editable),
            shared: { ...data.shared },
            light: { ...data.light },
            dark: { ...data.dark },
            initial: {
                shared: { ...data.shared },
                light: { ...data.light },
                dark: { ...data.dark },
            },
        };
        const chosenMode = document.documentElement.dataset.mode;
        const systemDark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
        activeMode = chosenMode === 'dark' || (!chosenMode && systemDark) ? 'dark' : 'light';
        updateHeader();
        applyPreview();
        renderControls();
        scheduleContrastCheck();
    };

    return { open };
};

export { createThemeEditor, TOKEN_GROUPS, toHexColor };
