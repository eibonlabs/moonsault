const css = `
p-desktop {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
}

p-desktop .desktop {
    flex: 1;
}

p-desktop .desktop-taskbar {
    position: relative;
    z-index: 1;
}

/* on the right, after the window buttons: arrange, the theme switch, the clock */
p-desktop .desktop-taskbar .m-taskbar-windows {
    order: 1;
}

p-desktop .desktop-taskbar .m-taskbar-arrange {
    order: 2;
}

/* the arrange menu opens to the left, so it stays on the screen */
p-desktop .desktop-taskbar .m-taskbar-arrange-menu {
    left: auto;
    right: 0;
}

p-desktop .desktop-taskbar m-theme-switch {
    order: 3;
    margin: 0 var(--m-space-1);
}

p-desktop .desktop-taskbar c-clock {
    order: 4;
}
`;

export default css;
