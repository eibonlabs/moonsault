const css = `
c-item-table {
    display: block;
}

c-item-table .table-wrap {
    padding: 0;
    overflow-x: auto;
}

c-item-table table {
    width: 100%;
    border-collapse: collapse;
}

c-item-table th,
c-item-table td {
    padding: 10px 14px;
    text-align: left;
    border-bottom: 1px solid var(--border);
    white-space: nowrap;
}

c-item-table th {
    font-size: 13px;
    font-weight: 600;
    color: var(--muted);
}

c-item-table tbody tr:last-child td {
    border-bottom: 0;
}

c-item-table tbody tr:hover {
    background: var(--bg);
}

c-item-table .number {
    text-align: right;
    font-variant-numeric: tabular-nums;
}

c-item-table .sku {
    font-family: var(--m-font-mono);
    font-size: var(--m-font-size-sm);
}
`;

export default css;
