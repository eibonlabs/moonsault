const css = `
c-stock-adjuster {
    display: block;
}

c-stock-adjuster .fields {
    display: grid;
    grid-template-columns: 1fr 1fr 2fr;
    gap: 12px;
}

c-stock-adjuster .actions {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 14px;
}

c-stock-adjuster .actions p {
    margin: 0;
}

@media (max-width: 640px) {
    c-stock-adjuster .fields {
        grid-template-columns: 1fr;
    }
}
`;

export default css;
