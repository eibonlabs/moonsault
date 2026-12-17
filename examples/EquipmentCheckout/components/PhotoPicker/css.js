const css = `
c-photo-picker {
    display: flex;
    flex-wrap: wrap;
    gap: var(--m-space-4);
}

c-photo-picker .preview :is(img, canvas) {
    display: block;
    width: 240px;
    height: 180px;
    border-radius: var(--m-radius);
    background: var(--m-surface-sunken);
    object-fit: contain;
}

c-photo-picker .choose {
    display: flex;
    flex: 1 1 220px;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--m-space-2);
    min-width: 0;
}

c-photo-picker input {
    max-width: 100%;
}

c-photo-picker .choose p {
    margin: 0;
}

c-photo-picker .help {
    color: var(--m-text-muted);
    font-size: var(--m-font-size-sm);
}
`;

export default css;
