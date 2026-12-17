const css = `
p-item {
    display: block;
}

p-item .back {
    margin-top: 0;
}

p-item .loading {
    color: var(--m-text-muted);
}

p-item .top {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: start;
    gap: var(--m-space-5);
}

p-item .photo {
    width: 100%;
    max-height: 420px;
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius-lg);
    background: var(--m-surface-sunken);
    object-fit: contain;
}

p-item h1 {
    margin-top: 0;
    overflow-wrap: anywhere;
}

p-item h2 {
    margin-top: var(--m-space-5);
}

p-item .holder {
    overflow-wrap: anywhere;
}

p-item .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--m-space-2);
}

p-item dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--m-space-2) var(--m-space-5);
    margin: 0;
}

p-item dt {
    color: var(--m-text-muted);
}

p-item dd {
    margin: 0;
    overflow-wrap: anywhere;
}

p-item .description {
    white-space: pre-wrap;
}

@media (max-width: 700px) {
    p-item .top {
        grid-template-columns: minmax(0, 1fr);
    }
}
`;

export default css;
