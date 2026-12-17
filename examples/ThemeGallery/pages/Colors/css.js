const css = `
p-colors {
    display: block;
}

p-colors .mode-note {
    display: inline-flex;
    align-items: center;
    gap: var(--m-space-2);
    padding: 4px 12px;
    border: 1px solid var(--m-border);
    border-radius: 999px;
    background: var(--m-surface);
    color: var(--m-text-muted);
    font-size: var(--m-font-size-sm);
}

p-colors .mode-note::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--m-accent);
}
`;

export default css;
