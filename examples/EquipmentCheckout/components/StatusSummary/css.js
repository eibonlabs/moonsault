const css = `
c-status-summary {
    display: block;
    border-bottom: 1px solid var(--m-border);
    background: var(--m-surface);
}

c-status-summary nav {
    display: flex;
    flex-wrap: wrap;
    gap: var(--m-space-1) var(--m-space-5);
    box-sizing: border-box;
    max-width: 1100px;
    margin: 0 auto;
    padding: var(--m-space-2) var(--m-space-5);
}

c-status-summary a {
    color: var(--m-text-muted);
    font-size: var(--m-font-size-sm);
}

c-status-summary strong {
    font-size: var(--m-font-size-lg);
    font-variant-numeric: tabular-nums;
}

c-status-summary .available {
    color: var(--m-success);
}

c-status-summary .out {
    color: var(--m-accent);
}

c-status-summary .overdue {
    color: var(--m-danger);
}
`;

export default css;
