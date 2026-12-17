const css = `
c-item-form {
    display: block;
}

c-item-form .fields {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 12px;
}

c-item-form .wide {
    grid-column: span 2;
}

c-item-form .actions {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 14px;
}

c-item-form .actions p {
    margin: 0;
}
`;

export default css;
