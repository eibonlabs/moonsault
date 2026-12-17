const css = `
c-event-log {
    display: flex;
    flex-direction: column;
    height: 100%;
    font-size: var(--m-font-size-sm);
}

c-event-log .event-tools {
    display: flex;
    justify-content: space-between;
    gap: var(--m-space-2);
    padding: var(--m-space-2);
    border-bottom: 1px solid var(--m-border);
}

c-event-log .event-filter {
    width: auto;
}

c-event-log .event-rows {
    flex: 1;
    min-height: 0;
    overflow: auto;
    margin: 0;
    padding: var(--m-space-1);
    list-style: none;
}

/* rows with a track are buttons: they undo the theme's button look (centred,
   one line, raised), so every row lines up the same: the time, the badge in
   a column of its own, and the text, cut short with "…" when it's too long */
c-event-log .event-row {
    display: grid;
    grid-template-columns: auto 5.5em minmax(0, 1fr);
    justify-content: stretch;
    justify-items: start;
    align-items: baseline;
    gap: var(--m-space-2);
    width: 100%;
    min-height: 0;
    margin: 0;
    padding: 6px var(--m-space-2);
    border: 0;
    border-radius: var(--m-radius);
    background: transparent;
    box-shadow: none;
    color: var(--m-text);
    font: inherit;
    text-align: left;
}

c-event-log .event-row .message {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

c-event-log button.event-row {
    cursor: pointer;
}

c-event-log button.event-row:hover {
    background: var(--m-hover);
    color: var(--m-text);
}

c-event-log button.event-row:active {
    transform: none;
}

c-event-log time {
    color: var(--m-text-faint);
    font-family: var(--m-font-mono);
    font-size: 12px;
}

c-event-log .event-empty {
    margin: var(--m-space-4);
    color: var(--m-text-muted);
    text-align: center;
}
`;

export default css;
