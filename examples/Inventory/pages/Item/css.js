const css = `
p-item {
    display: block;
}

p-item .back {
    display: inline-block;
    margin-bottom: 16px;
    text-decoration: none;
}

p-item header h1 {
    margin-bottom: 4px;
}

p-item .stock {
    margin: 0;
    font-size: 17px;
}

p-item .details .fields {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 12px;
}

p-item .details .wide {
    grid-column: span 2;
}

p-item .details .actions {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 14px;
}

p-item .details .actions p {
    margin: 0;
}

p-item .details .delete {
    margin-left: auto;
}

p-item .confirm-delete h2 {
    margin-top: 0;
    font-size: var(--m-font-size-lg);
}

p-item .confirm-delete .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--m-space-2);
}
`;

export default css;
