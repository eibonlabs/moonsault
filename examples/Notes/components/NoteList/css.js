const css = `
c-note-list {
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--surface);
    border-right: 1px solid var(--border);
}

c-note-list .note-list-tools {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-bottom: 1px solid var(--border);
}

c-note-list .note-list-new {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
}

c-note-list .note-list-search input {
    width: 100%;
    box-sizing: border-box;
}

c-note-list .note-list-items {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    margin: 0;
    padding: 6px;
    list-style: none;
}

c-note-list .note-list-item {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 8px;
    width: 100%;
    padding: 8px 10px;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}

c-note-list .note-list-item:hover {
    background: var(--hover);
}

c-note-list .note-list-item[aria-current="true"] {
    background: var(--selected);
}

c-note-list .note-list-title {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-weight: 600;
}

c-note-list .note-list-date {
    color: var(--muted);
    font-size: 12px;
}

c-note-list .note-list-preview {
    grid-column: 1 / -1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--muted);
    font-size: 13px;
}

c-note-list .note-list-empty {
    margin: 0;
    padding: 16px;
    color: var(--muted);
}
`;

export default css;
