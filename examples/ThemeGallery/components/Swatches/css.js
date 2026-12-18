const css = `
c-swatches {
    display: block;
}

c-swatches .swatches {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: var(--m-space-3);
    margin: 0;
    padding: 0;
    list-style: none;
}

c-swatches[data-group="gradients"] .swatches {
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}

/* each swatch is a button that copies var(--name) */
c-swatches .swatch {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    min-height: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius-lg);
    background: var(--m-surface);
    box-shadow: var(--m-shadow-sm);
    color: var(--m-text);
    font-weight: normal;
    line-height: var(--m-line-height);
    text-align: left;
    white-space: normal;
}

c-swatches .swatch:hover {
    border-color: var(--m-accent);
    background: var(--m-surface);
}

c-swatches .preview {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 72px;
    border-bottom: 1px solid var(--m-border);
}

/* a checkerboard behind colours, so see-through ones show as see-through */
c-swatches[data-kind="color"] .preview {
    background-color: var(--m-surface);
    background-image:
        linear-gradient(45deg, var(--m-surface-sunken) 25%, transparent 25%, transparent 75%, var(--m-surface-sunken) 75%),
        linear-gradient(45deg, var(--m-surface-sunken) 25%, transparent 25%, transparent 75%, var(--m-surface-sunken) 75%);
    background-position: 0 0, 8px 8px;
    background-size: 16px 16px;
}

c-swatches .fill {
    width: 100%;
    height: 100%;
}

c-swatches[data-kind="text"] .preview {
    background: var(--m-surface);
    font-size: var(--m-font-size-xl);
    font-weight: var(--m-font-weight-strong);
}

/* text on the accent or danger is shown on its matching background */
c-swatches[data-kind="text"] .preview.on-accent {
    background: var(--m-gradient-accent);
}

c-swatches[data-kind="text"] .preview.on-danger {
    background: var(--m-danger);
}

c-swatches[data-kind="gradient"] .preview {
    height: 96px;
}

c-swatches[data-kind="shadow"] .preview,
c-swatches[data-kind="radius"] .preview {
    height: 96px;
    background: var(--m-bg);
}

c-swatches .card {
    width: 60%;
    height: 52px;
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius);
    background: var(--m-surface);
}

c-swatches[data-kind="radius"] .card {
    border: 2px solid var(--m-accent);
    background: var(--m-accent-soft);
}

c-swatches[data-kind="space"] .preview,
c-swatches[data-kind="font-size"] .preview {
    justify-content: flex-start;
    padding: 0 var(--m-space-4);
    background: var(--m-surface-sunken);
}

c-swatches .bar {
    height: 16px;
    border-radius: 2px;
    background: var(--m-gradient-accent);
}

c-swatches .sample {
    font-weight: var(--m-font-weight-strong);
    line-height: 1;
}

c-swatches .label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--m-space-2) var(--m-space-3);
}

c-swatches .name {
    font-family: var(--m-font-mono);
    font-size: var(--m-font-size-sm);
    font-weight: var(--m-font-weight-strong);
}

c-swatches .value {
    overflow: hidden;
    color: var(--m-text-muted);
    font-family: var(--m-font-mono);
    font-size: 11.5px;
    white-space: nowrap;
    text-overflow: ellipsis;
}

c-swatches .swatches-status {
    min-height: 1.5em;
    margin: var(--m-space-2) 0 0;
    color: var(--m-success);
    font-size: var(--m-font-size-sm);
}
`;

export default css;
