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
    min-height: 52px;
    padding: 0 var(--m-space-5);
}

c-header .app-title {
    margin: 0;
    font-size: var(--m-font-size-lg);
    font-weight: var(--m-font-weight-strong);
    letter-spacing: 0;
}

c-header h2 {
    position: absolute;
    top: -999px;
    left: -999px;
}

c-header nav {
    display: flex;
    flex: 1;
    gap: var(--m-space-1);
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
