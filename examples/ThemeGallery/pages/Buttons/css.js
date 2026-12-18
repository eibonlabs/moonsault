const css = `
p-buttons {
    display: block;
}

p-buttons .pressed {
    color: var(--m-text-muted);
}

p-buttons .role {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--m-space-3);
}

p-buttons .role p {
    margin: 0;
}

p-buttons .divider {
    width: 1px;
    height: 24px;
    margin: 0 var(--m-space-1);
    background: var(--m-border);
}

/* a toolbar: quiet buttons on a raised bar */
p-buttons .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--m-space-1);
    padding: var(--m-space-2);
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius-lg);
    background: var(--m-gradient-bar);
    box-shadow: var(--m-shadow-sm);
}

p-buttons .toolbar .spacer {
    flex: 1;
}

p-buttons button.icon {
    width: var(--m-control-height);
    padding: 0;
}

p-buttons button.icon[aria-pressed="true"] {
    background: var(--m-accent-soft);
    color: var(--m-accent);
}

/* a button group: buttons joined into one control */
p-buttons .segmented {
    display: inline-flex;
}

p-buttons .segmented button {
    border-radius: 0;
    box-shadow: none;
}

p-buttons .segmented button + button {
    margin-left: -1px;
}

p-buttons .segmented button:first-child {
    border-radius: var(--m-radius) 0 0 var(--m-radius);
}

p-buttons .segmented button:last-child {
    border-radius: 0 var(--m-radius) var(--m-radius) 0;
}

p-buttons .segmented button[aria-pressed="true"] {
    position: relative;
    border-color: var(--m-accent);
    background: var(--m-accent-soft);
    color: var(--m-accent);
}

/* a small spinner while the busy button is working */
p-buttons .busy-demo[aria-busy="true"] svg {
    animation: p-buttons-spin 0.8s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
    p-buttons .busy-demo[aria-busy="true"] svg {
        animation: none;
    }
}

@keyframes p-buttons-spin {
    to {
        transform: rotate(360deg);
    }
}
`;

export default css;
