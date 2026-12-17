const css = `
c-header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: block;
    border-bottom: 1px solid var(--m-border);
    background: var(--m-gradient-bar);
}

c-header header {
    display: flex;
    align-items: center;
    gap: var(--m-space-5);
    min-height: 56px;
    padding: 0 var(--m-space-5);
}

c-header .brand {
    display: flex;
    align-items: center;
    gap: var(--m-space-2);
    color: var(--m-text);
    font-size: var(--m-font-size-lg);
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
}

c-header nav {
    display: flex;
    flex: 1;
    gap: var(--m-space-1);
    overflow-x: auto;
}

c-header nav a {
    padding: 6px 10px;
    border-radius: var(--m-radius);
    color: var(--m-text-muted);
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
}

c-header nav a:hover {
    background: var(--m-hover);
    color: var(--m-text);
    text-decoration: none;
}

c-header nav a[aria-current="page"] {
    background: var(--m-accent-soft);
    color: var(--m-accent);
}

@media (max-width: 640px) {
    c-header header {
        flex-wrap: wrap;
        gap: var(--m-space-2);
        padding: var(--m-space-2) var(--m-space-3);
    }

    c-header nav {
        order: 3;
        flex-basis: 100%;
    }
}
`;

export default css;
