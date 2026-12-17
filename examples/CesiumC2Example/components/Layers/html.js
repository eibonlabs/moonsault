const html = `
<fieldset>
    <legend data-localize="layersTracks">Tracks</legend>
    <label><input type="checkbox" data-layer="air"><span class="swatch air"></span><span data-localize="kindsAir">Aircraft</span><span class="count" data-count="air"></span></label>
    <label><input type="checkbox" data-layer="sea"><span class="swatch sea"></span><span data-localize="kindsSea">Ships</span><span class="count" data-count="sea"></span></label>
    <label><input type="checkbox" data-layer="ground"><span class="swatch ground"></span><span data-localize="kindsGround">Ground units</span><span class="count" data-count="ground"></span></label>
</fieldset>
<fieldset>
    <legend data-localize="layersOverlays">On the globe</legend>
    <label><input type="checkbox" data-layer="labels"><span data-localize="layerLabels">Names</span></label>
    <label><input type="checkbox" data-layer="trails"><span data-localize="layerTrails">Trails</span></label>
    <label><input type="checkbox" data-layer="areas"><span data-localize="layerAreas">Areas of interest</span></label>
</fieldset>
`;

export default html;
