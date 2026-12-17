const css = `
p-edit-item {
    display: grid;
    gap: var(--m-space-4);
    max-width: 760px;
}

p-edit-item h1 {
    margin: 0;
}

p-edit-item .loading {
    color: var(--m-text-muted);
}

p-edit-item form {
    display: grid;
    gap: var(--m-space-4);
}

p-edit-item fieldset {
    min-width: 0;
    margin: 0;
}

p-edit-item .fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
    gap: var(--m-space-3);
}

p-edit-item .wide {
    grid-column: 1 / -1;
}

p-edit-item .actions {
    display: flex;
    gap: var(--m-space-2);
}
`;

export default css;
