const css = `
c-note-editor {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
}

c-note-editor .note-editor-empty {
    margin: auto;
    padding: 24px;
    color: var(--muted);
    text-align: center;
}

c-note-editor .note-editor-form {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    padding: 12px 20px 16px;
}

c-note-editor .note-editor-form[hidden] {
    display: none;
}

c-note-editor .note-editor-bar {
    display: flex;
    align-items: center;
    gap: 12px;
}

c-note-editor .note-editor-back {
    display: none;
}

c-note-editor .note-editor-status {
    flex: 1;
    color: var(--muted);
    font-size: 13px;
}

c-note-editor .note-editor-status.error {
    color: var(--danger);
}

c-note-editor .note-editor-notice {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin: 0;
    padding: 8px 12px;
    border-radius: var(--radius);
    background: var(--notice-bg);
}

c-note-editor .note-editor-notice[hidden] {
    display: none;
}

c-note-editor .note-editor-title,
c-note-editor .note-editor-body {
    width: 100%;
    box-sizing: border-box;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
}

c-note-editor .note-editor-title {
    padding: 6px 0;
    font-size: 22px;
    font-weight: 600;
}

c-note-editor .note-editor-body-label {
    display: flex;
    flex: 1;
    min-height: 0;
}

c-note-editor .note-editor-body {
    flex: 1;
    min-height: 120px;
    padding: 0;
    resize: none;
    line-height: 1.55;
}

c-note-editor .note-editor-title:focus-visible,
c-note-editor .note-editor-body:focus-visible {
    outline: 2px solid var(--m-focus);
    outline-offset: 2px;
    border-radius: var(--m-radius-sm);
}

c-note-editor .note-editor-meta {
    margin: 0;
    color: var(--muted);
    font-size: 12px;
}

c-note-editor .note-editor-confirm {
    max-width: 360px;
}

c-note-editor .note-editor-confirm p {
    margin: 0 0 16px;
}

c-note-editor .note-editor-confirm-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

@media (max-width: 520px) {
    c-note-editor .note-editor-back {
        display: flex;
        align-items: center;
        gap: 4px;
    }
}
`;

export default css;
