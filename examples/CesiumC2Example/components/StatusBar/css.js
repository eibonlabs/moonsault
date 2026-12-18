const css = `
c-status-bar {
    display: flex;
    align-items: center;
    gap: var(--m-space-4);
    padding: var(--m-space-2) var(--m-space-3);
    background: color-mix(in srgb, var(--m-surface) 82%, transparent);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--m-border);
    box-shadow: var(--m-shadow-sm);
    font-size: var(--m-font-size-sm);
    white-space: nowrap;
    /* never wider than the page, so it can't push the panels off it */
    min-width: 0;
    overflow: hidden;
}

c-status-bar .brand {
    display: flex;
    align-items: center;
    gap: var(--m-space-2);
    line-height: 1.2;
}

c-status-bar .brand h1 {
    display: block;
    margin: 0;
    font-size: var(--m-font-size);
    font-weight: var(--m-font-weight-strong);
}

c-status-bar .mission {
    color: var(--m-text-muted);
    font-size: 12px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

c-status-bar .live {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--m-success);
    font-weight: var(--m-font-weight-strong);
    font-size: 12px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
}

c-status-bar .live-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
    box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 25%, transparent);
    animation: c2-pulse 1.6s ease-in-out infinite;
}

c-status-bar .live.paused {
    color: var(--m-text-faint);
}

c-status-bar .live.paused .live-dot {
    animation: none;
}

@keyframes c2-pulse {
    50% { opacity: 0.35; }
}

@media (prefers-reduced-motion: reduce) {
    c-status-bar .live-dot {
        animation: none;
    }
}

c-status-bar .counts {
    display: flex;
    gap: var(--m-space-1);
}

c-status-bar .readout {
    display: flex;
    flex-direction: column;
    line-height: 1.25;
}

c-status-bar .readout-label {
    color: var(--m-text-faint);
    font-size: 11px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
}

c-status-bar .cursor-position,
c-status-bar .clock-time {
    min-width: 13ch;
    font-family: var(--m-font-mono);
    font-variant-numeric: tabular-nums;
}

c-status-bar .cursor-position {
    min-width: 25ch;
}

c-status-bar .actions {
    display: flex;
    align-items: center;
    gap: var(--m-space-1);
    margin-left: auto;
}

c-status-bar .actions > button {
    min-height: 30px;
    padding: 0 var(--m-space-3);
}

/* narrower windows: drop what matters least */
@media (max-width: 1320px) {
    c-status-bar .mission,
    c-status-bar .cursor-readout {
        display: none;
    }
}

@media (max-width: 1060px) {
    c-status-bar .brand h1,
    c-status-bar .live-text {
        display: none;
    }
}
`;

export default css;
