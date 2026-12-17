const css = `
c-movement-history {
    display: block;
}

c-movement-history .movements {
    list-style: none;
    margin: 0;
    padding: 0 16px;
}

c-movement-history li {
    display: grid;
    grid-template-columns: 5em 10em 1fr auto;
    gap: 12px;
    align-items: baseline;
    padding: 10px 0;
    border-bottom: 1px solid var(--border);
}

c-movement-history li:last-child {
    border-bottom: 0;
}

c-movement-history .change {
    font-weight: 700;
    text-align: right;
    font-variant-numeric: tabular-nums;
}

c-movement-history .change.in {
    color: var(--ok);
}

c-movement-history .change.out {
    color: var(--out);
}

c-movement-history time {
    font-size: 13px;
    color: var(--muted);
}
`;

export default css;
