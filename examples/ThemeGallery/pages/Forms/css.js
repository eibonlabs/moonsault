const css = `
p-forms {
    display: block;
}

p-forms .forms-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 320px;
    align-items: start;
    gap: var(--m-space-5);
}

p-forms .preview {
    position: sticky;
    top: 72px;
}

p-forms .preview pre {
    max-height: 60vh;
    margin: 0;
}

p-forms .fields {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: var(--m-space-4);
}

p-forms .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-weight: 500;
}

p-forms .field.wide {
    grid-column: 1 / -1;
}

p-forms .field .hint {
    color: var(--m-text-muted);
    font-weight: normal;
}

p-forms .field .error {
    color: var(--m-danger);
    font-weight: normal;
}

p-forms .required {
    color: var(--m-danger);
    text-decoration: none;
}

p-forms .choices {
    display: flex;
    flex-wrap: wrap;
    gap: var(--m-space-2) var(--m-space-5);
}

p-forms .choices + .choices {
    margin-top: var(--m-space-3);
}

p-forms .choice {
    display: inline-flex;
    align-items: center;
    gap: var(--m-space-2);
    cursor: pointer;
}

p-forms .actions {
    display: flex;
    gap: var(--m-space-2);
}

p-forms .actions .spacer {
    flex: 1;
}

p-forms .alert {
    margin-bottom: var(--m-space-4);
}

p-forms .alert ul {
    margin: var(--m-space-2) 0 0;
}

@media (max-width: 900px) {
    p-forms .forms-layout {
        grid-template-columns: 1fr;
    }

    p-forms .preview {
        position: static;
    }
}
`;

export default css;
