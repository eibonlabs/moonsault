// the theme's custom properties (src/assets/css/theme.css), in groups, with
// how to show each one. <c-swatches data-group="..."> shows a group
const tokenGroups = {
    surfaces: { kind: 'color', tokens: ['--m-bg', '--m-surface', '--m-surface-raised', '--m-surface-sunken', '--m-hover'] },
    lines: { kind: 'color', tokens: ['--m-border', '--m-border-strong', '--m-focus', '--m-selection', '--m-selected-background'] },
    text: { kind: 'text', tokens: ['--m-text', '--m-text-muted', '--m-text-faint', '--m-on-accent', '--m-on-danger'] },
    accents: { kind: 'color', tokens: ['--m-accent', '--m-accent-hover', '--m-accent-soft', '--m-teal', '--m-teal-soft', '--m-violet', '--m-violet-soft'] },
    states: { kind: 'color', tokens: ['--m-danger', '--m-danger-soft', '--m-success', '--m-success-soft', '--m-warning', '--m-warning-soft'] },
    gradients: { kind: 'gradient', tokens: ['--m-gradient-bar', '--m-gradient-raised', '--m-gradient-accent', '--m-gradient-accent-hover', '--m-backdrop'] },
    shadows: { kind: 'shadow', tokens: ['--m-shadow-sm', '--m-shadow', '--m-shadow-lg', '--m-selected-shadow'] },
    radii: { kind: 'radius', tokens: ['--m-radius-sm', '--m-radius', '--m-radius-lg'] },
    spacing: { kind: 'space', tokens: ['--m-space-1', '--m-space-2', '--m-space-3', '--m-space-4', '--m-space-5', '--m-space-6'] },
    fontSizes: { kind: 'font-size', tokens: ['--m-font-size-sm', '--m-font-size', '--m-font-size-lg', '--m-font-size-xl', '--m-font-size-2xl'] }
};

/**
 * The value of a custom property now (it changes with light and dark mode).
 *
 * @param {string} token - e.g. '--m-accent'
 * @returns {string}
 */
const tokenValue = (token) => getComputedStyle(document.documentElement).getPropertyValue(token).trim();

export { tokenGroups, tokenValue };
