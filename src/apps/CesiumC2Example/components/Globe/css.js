const css = `
c-globe {
    position: absolute;
    inset: 0;
    display: block;
    background: #02060c;
}

c-globe .viewer {
    position: absolute;
    inset: 0;
}

/* Cesium's credits, in the middle above the taskbar, clear of the panels */
c-globe .cesium-widget-credits {
    bottom: 48px !important;
    left: 50% !important;
    transform: translateX(-50%);
    opacity: 0.7;
}

c-globe .globe-message {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    max-width: 420px;
    margin: 0;
    padding: var(--m-space-4);
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius-lg);
    background: var(--m-surface);
    color: var(--m-text-muted);
    text-align: center;
}
`;

export default css;
