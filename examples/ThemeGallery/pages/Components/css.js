const css = `
p-components {
    display: block;
}

p-components .stats {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
}

p-components .stat {
    display: flex;
    flex-direction: column;
    gap: var(--m-space-1);
}

p-components .stat-label {
    color: var(--m-text-muted);
    font-size: var(--m-font-size-sm);
}

p-components .stat-value {
    font-size: var(--m-font-size-2xl);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}

p-components .stat-value.danger {
    color: var(--m-danger);
}

p-components .stat-change {
    color: var(--m-text-muted);
    font-size: var(--m-font-size-sm);
}

p-components .stat-change.up {
    color: var(--m-success);
}

p-components .stat-change.down {
    color: var(--m-danger);
}

/* a card on the theme's aurora */
p-components .stat.feature {
    border-color: transparent;
    background: var(--m-backdrop);
    color: var(--m-text);
}

p-components .stat.feature .stat-value {
    font-family: var(--m-font-mono);
    font-size: var(--m-font-size-lg);
}

p-components .stat.feature .stat-label,
p-components .stat.feature .stat-change {
    color: var(--m-text);
}

p-components .table-panel {
    padding: 0;
    overflow-x: auto;
}

p-components table {
    margin: 0;
}

p-components th:first-child,
p-components td:first-child {
    padding-left: var(--m-space-4);
}

p-components tbody tr:last-child td {
    border-bottom: 0;
}

p-components .number {
    text-align: right;
}

/* column headings are buttons that sort the table */
p-components .sort {
    min-height: 0;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
}

p-components .sort:hover {
    background: none;
    color: var(--m-text);
}

p-components th[aria-sort] .sort::after {
    content: " ↑";
}

p-components th[aria-sort="descending"] .sort::after {
    content: " ↓";
}

p-components td progress {
    width: 120px;
    vertical-align: middle;
}

p-components .percent {
    display: inline-block;
    min-width: 3.5em;
    color: var(--m-text-muted);
    margin-right: var(--m-space-2);
}

p-components .progress-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: var(--m-space-4);
}

p-components .progress-list label {
    display: flex;
    flex-direction: column;
    gap: var(--m-space-2);
}

p-components .progress-list progress,
p-components .progress-list meter {
    width: 100%;
}

p-components .dialog-result {
    color: var(--m-text-muted);
}

p-components .confirm h2 {
    font-size: var(--m-font-size-lg);
}

p-components .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--m-space-2);
}

p-components .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--m-space-6);
    text-align: center;
}

p-components .empty svg {
    margin-bottom: var(--m-space-3);
    color: var(--m-text-faint);
}

p-components .empty p {
    max-width: 380px;
    color: var(--m-text-muted);
}
`;

export default css;
