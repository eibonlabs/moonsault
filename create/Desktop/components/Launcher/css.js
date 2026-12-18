const css = `
c-launcher {
    position: relative;
    display: block;
}

c-launcher .launcher-button {
    min-height: 32px;
    margin: 0;
    padding: 0 var(--m-space-4);
}

/* centred on its capital letters, whatever the font, like the taskbar's buttons */
c-launcher .launcher-label {
    text-box: trim-both cap alphabetic;
}

c-launcher .launcher-menu {
    position: absolute;
    bottom: calc(100% + 6px);
    left: 0;
    width: 320px;
    max-height: 60vh;
    overflow: auto;
    padding: 8px;
    box-sizing: border-box;
    background: var(--desktop-menu-background);
    color: var(--desktop-menu-color);
    border: 1px solid var(--desktop-menu-border);
    border-radius: var(--m-radius-lg);
    box-shadow: var(--m-shadow-lg);
}

c-launcher .launcher-title {
    margin: 4px 8px 8px;
    font-size: var(--m-font-size-sm);
    font-weight: var(--m-font-weight-strong);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--m-text-faint);
}

c-launcher .launcher-apps {
    list-style: none;
    margin: 0;
    padding: 0;
}

c-launcher .launcher-app {
    display: grid;
    grid-template-columns: 24px 1fr;
    column-gap: 10px;
    align-items: center;
    width: 100%;
    margin: 0;
    min-height: 0;
    padding: 8px;
    border: 0;
    border-radius: var(--m-radius);
    background: transparent;
    box-shadow: none;
    color: inherit;
    white-space: normal;
    font: inherit;
    font-weight: normal;
    text-align: left;
    cursor: pointer;
}

c-launcher .launcher-app:hover {
    background: var(--desktop-menu-hover);
    box-shadow: none;
}

c-launcher .launcher-app:focus-visible {
    background: var(--desktop-menu-hover);
    outline: 2px solid var(--m-focus);
    outline-offset: -2px;
}

c-launcher .launcher-app img {
    grid-row: span 2;
    width: 24px;
    height: 24px;
}

c-launcher .launcher-app-title {
    font-weight: var(--m-font-weight-strong);
}

c-launcher .launcher-app-description {
    grid-column: 2;
    font-size: var(--m-font-size-sm);
    color: var(--m-text-muted);
    line-height: 1.35;
}

c-launcher .launcher-empty,
c-launcher .launcher-error {
    margin: 8px;
}
`;

export default css;
