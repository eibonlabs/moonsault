const css = `
p-notes {
    display: grid;
    grid-template-columns: minmax(200px, 300px) 1fr;
    height: 100%;
    min-height: 0;
}

/* a narrow window shows the list, or the note that's open */
@media (max-width: 520px) {
    p-notes {
        grid-template-columns: 1fr;
    }

    p-notes.notes-has-note c-note-list,
    p-notes:not(.notes-has-note) c-note-editor {
        display: none;
    }
}
`;

export default css;
