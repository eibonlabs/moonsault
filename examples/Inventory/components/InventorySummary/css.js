const css = `
c-inventory-summary {
    display: block;
}

c-inventory-summary .cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
    margin: 0;
}

c-inventory-summary .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 14px 16px;
}

c-inventory-summary dt {
    font-size: 13px;
    color: var(--muted);
}

c-inventory-summary dd {
    margin: 6px 0 0;
    font-size: 26px;
    font-weight: 700;
}

c-inventory-summary .card.attention.has-low dd {
    color: var(--out);
}
`;

export default css;
