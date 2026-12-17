const html = `
<h3>Desktop</h3>
<p class="desktop-intro">
    Windows can hold any component. Drag a title bar to move a window (drag it to an edge of the desktop to snap it there),
    drag an edge to resize it, and use the taskbar to switch between windows. The button at the left of the taskbar
    arranges the windows: cascade, tile them horizontally or vertically, or put them in a grid.
</p>
<div class="desktop-tools">
    <button type="button" class="desktop-new-window">New window</button>
</div>
<div class="desktop-frame">
    <m-desktop>
        <m-window data-title="Hello World" data-x="24" data-y="24" data-width="360" data-height="180">
            <c-hello-world></c-hello-world>
        </m-window>
        <m-window data-title="About windows" data-x="140" data-y="110" data-width="420" data-height="220">
            <div class="desktop-note">
                <p>This window is an <code>&lt;m-window&gt;</code> inside an <code>&lt;m-desktop&gt;</code>.</p>
                <p>On its title bar, the arrow keys move it and Shift with the arrow keys resizes it.</p>
            </div>
        </m-window>
    </m-desktop>
    <m-taskbar></m-taskbar>
</div>
`;

export default html;
