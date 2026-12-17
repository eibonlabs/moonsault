const css = `
p-operations {
    position: fixed;
    inset: 0;
    display: block;
    overflow: hidden;
}

/* over the globe; only the bars and the windows catch the pointer, so the
   globe can be dragged and clicked everywhere else */
p-operations .operations-overlay {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-rows: auto 1fr auto;
    grid-template-columns: minmax(0, 1fr);
    pointer-events: none;
}

p-operations c-status-bar,
p-operations .operations-taskbar,
p-operations .operations-desktop > m-window {
    pointer-events: auto;
}

p-operations .operations-desktop {
    min-height: 0;
}
`;

export default css;
