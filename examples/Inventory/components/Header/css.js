const css = `
c-header {
    display: block;
    border-bottom: 1px solid var(--m-border);
    background: var(--m-gradient-bar);
}

c-header header {
    display: flex;
    align-items: center;
    gap: var(--m-space-5);
    max-width: 1100px;
    min-height: 56px;
    margin: 0 auto;
    padding: 0 20px;
}

c-header .brand {
    color: var(--m-text);
    font-size: var(--m-font-size-lg);
    font-weight: 700;
    text-decoration: none;
}

c-header nav {
    display: flex;
    gap: var(--m-space-1);
    flex: 1;
}

c-header nav a {
    padding: 6px 10px;
    border-radius: var(--m-radius);
    color: var(--m-text-muted);
    font-weight: 500;
    text-decoration: none;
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
`;

export default css;
