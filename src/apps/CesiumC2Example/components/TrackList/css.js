const css = `
c-track-list {
    display: flex;
    flex-direction: column;
    height: 100%;
    font-size: var(--m-font-size-sm);
}

c-track-list .track-filters {
    display: flex;
    gap: var(--m-space-2);
    padding: var(--m-space-2) var(--m-space-2) 0;
}

c-track-list .track-search {
    flex: 1;
    min-width: 0;
}

c-track-list .track-status {
    width: auto;
}

c-track-list .track-count {
    margin: var(--m-space-2) var(--m-space-3) var(--m-space-1);
    color: var(--m-text-faint);
    font-size: 12px;
}

c-track-list .track-rows {
    flex: 1;
    min-height: 0;
    overflow: auto;
    margin: 0;
    padding: 0 var(--m-space-1) var(--m-space-2);
    list-style: none;
}

c-track-list .track-row {
    display: grid;
    grid-template-columns: 14px 1fr auto 52px 74px;
    align-items: center;
    gap: var(--m-space-2);
    width: 100%;
    min-height: 34px;
    margin: 0;
    padding: 0 var(--m-space-2);
    border: 0;
    border-radius: var(--m-radius);
    background: transparent;
    box-shadow: none;
    color: var(--m-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
}

c-track-list .track-row:hover {
    background: var(--m-hover);
}

/* the selected track: pressed into the list (the theme's selected look),
   with its name in the accent */
c-track-list .track-row[aria-current="true"] {
    background: var(--m-selected-background);
    box-shadow: var(--m-selected-shadow);
}

c-track-list .track-row[aria-current="true"] .name {
    color: var(--m-accent);
}

c-track-list .name {
    overflow: hidden;
    font-weight: var(--m-font-weight-strong);
    text-overflow: ellipsis;
    white-space: nowrap;
}

c-track-list .kind,
c-track-list .speed {
    color: var(--m-text-muted);
}

c-track-list .speed {
    font-family: var(--m-font-mono);
    font-variant-numeric: tabular-nums;
    text-align: right;
}

c-track-list .badge {
    justify-self: end;
}

c-track-list .track-empty {
    margin: var(--m-space-4);
    color: var(--m-text-muted);
    text-align: center;
}

/* the same symbols as on the globe */
c-track-list .symbol {
    width: 12px;
    height: 12px;
    background: var(--m-accent);
}

c-track-list .symbol.air {
    clip-path: polygon(50% 0, 100% 100%, 50% 75%, 0 100%);
}

c-track-list .symbol.sea {
    background: var(--m-teal);
    clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
}

c-track-list .symbol.ground {
    background: var(--m-violet);
    border-radius: 2px;
}

c-track-list .symbol.lost {
    background: var(--m-text-faint);
}
`;

export default css;
