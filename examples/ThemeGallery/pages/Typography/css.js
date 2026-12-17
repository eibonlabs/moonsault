const css = `
p-typography {
    display: block;
}

p-typography .specimen-headings > :last-child,
p-typography .text-specimen > :last-child {
    margin-bottom: 0;
}

p-typography .lists {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: var(--m-space-5);
}

p-typography dt {
    font-weight: var(--m-font-weight-strong);
}

p-typography dd {
    margin: 0 0 var(--m-space-2);
    color: var(--m-text-muted);
}

p-typography .font-name {
    margin-bottom: var(--m-space-2);
}

p-typography .font-sample {
    margin: 0;
    font-size: var(--m-font-size-xl);
}

p-typography .font-sample.mono {
    font-family: var(--m-font-mono);
}
`;

export default css;
