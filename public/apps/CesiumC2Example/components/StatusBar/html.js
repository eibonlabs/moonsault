const html = `
<div class="brand">
    <img src="${moonsault.currentAppPath}favicon.svg" alt="" width="26" height="26">
    <div>
        <strong data-localize="appTitle">Cesium C2 Example</strong>
        <span class="mission" data-localize="mission">Exercise Coastal Watch</span>
    </div>
</div>
<span class="live" role="status"><span class="live-dot"></span><span class="live-text"></span></span>
<div class="counts">
    <span class="badge accent"><b class="count-all">0</b>&nbsp;<span data-localize="countTracks">tracks</span></span>
    <span class="badge warning"><b class="count-alert">0</b>&nbsp;<span data-localize="countAlert">in areas</span></span>
    <span class="badge danger"><b class="count-lost">0</b>&nbsp;<span data-localize="countLost">lost</span></span>
</div>
<div class="readout cursor-readout">
    <span class="readout-label" data-localize="cursorLabel">Cursor</span>
    <span class="cursor-position">—</span>
</div>
<div class="readout">
    <span class="readout-label">UTC</span>
    <span class="clock-time"></span>
</div>
<div class="actions">
    <button type="button" class="quiet pause"></button>
    <button type="button" class="quiet home" data-localize="homeView" disabled>Home view</button>
    <button type="button" class="quiet mode" data-localize="view2D" disabled>2D map</button>
    <button type="button" class="quiet reset-panels" data-localize="resetPanels">Reset panels</button>
    <m-theme-switch></m-theme-switch>
</div>
`;

export default html;
