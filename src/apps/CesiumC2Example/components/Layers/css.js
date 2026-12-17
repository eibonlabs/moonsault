const css = `
c-layers {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--m-space-3);
    padding: var(--m-space-3);
    font-size: var(--m-font-size-sm);
}

c-layers fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
}

c-layers legend {
    margin-bottom: var(--m-space-2);
    padding: 0;
    color: var(--m-text-faint);
    font-size: 11px;
    font-weight: var(--m-font-weight-strong);
    letter-spacing: 0.06em;
    text-transform: uppercase;
}

c-layers label {
    display: flex;
    align-items: center;
    gap: var(--m-space-2);
    min-height: 30px;
    margin: 0;
    cursor: pointer;
}

c-layers .swatch {
    width: 10px;
    height: 10px;
    border-radius: 2px;
}

c-layers .swatch.air { background: var(--m-accent); }
c-layers .swatch.sea { background: var(--m-teal); }
c-layers .swatch.ground { background: var(--m-violet); }

c-layers .count {
    margin-left: auto;
    color: var(--m-text-faint);
    font-family: var(--m-font-mono);
}
`;

export default css;
