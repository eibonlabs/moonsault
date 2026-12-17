const css = `
c-track-details {
    display: block;
    padding: var(--m-space-3);
    font-size: var(--m-font-size-sm);
}

c-track-details .details-empty {
    padding: var(--m-space-6) var(--m-space-3);
    color: var(--m-text-muted);
    text-align: center;
}

c-track-details .details-empty p {
    margin: 0 0 var(--m-space-1);
}

c-track-details .hint {
    color: var(--m-text-faint);
}

c-track-details header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--m-space-2);
    margin-bottom: var(--m-space-3);
}

c-track-details h2 {
    margin: 0;
    font-size: var(--m-font-size-lg);
}

c-track-details .details-badges {
    display: flex;
    gap: var(--m-space-1);
}

c-track-details dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 6px var(--m-space-3);
    margin: 0 0 var(--m-space-3);
}

c-track-details dt {
    color: var(--m-text-muted);
}

c-track-details dd {
    margin: 0;
    font-family: var(--m-font-mono);
    font-variant-numeric: tabular-nums;
}

c-track-details .details-actions {
    display: flex;
    gap: var(--m-space-2);
}
`;

export default css;
