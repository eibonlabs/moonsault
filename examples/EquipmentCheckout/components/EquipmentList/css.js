const css = `
c-equipment-list {
    display: block;
}

c-equipment-list .muted {
    color: var(--m-text-muted);
    font-size: var(--m-font-size-sm);
}

c-equipment-list .items {
    display: grid;
    gap: var(--m-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
}

c-equipment-list li {
    display: grid;
    grid-template-columns: 80px minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--m-space-4);
    padding: var(--m-space-3);
}

c-equipment-list img {
    width: 80px;
    height: 60px;
    border-radius: var(--m-radius-sm);
    object-fit: cover;
}

c-equipment-list .about {
    min-width: 0;
    overflow-wrap: anywhere;
}

c-equipment-list .name {
    font-weight: 600;
}

c-equipment-list .about p,
c-equipment-list .state p {
    margin: 0;
    color: var(--m-text-muted);
    font-size: var(--m-font-size-sm);
}

c-equipment-list .state {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--m-space-1);
    min-width: 0;
    overflow-wrap: anywhere;
    text-align: right;
}

@media (max-width: 600px) {
    c-equipment-list li {
        grid-template-columns: 80px minmax(0, 1fr);
    }

    c-equipment-list .state {
        grid-column: 2;
        align-items: flex-start;
        text-align: left;
    }
}
`;

export default css;
