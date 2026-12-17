import '../../components/Swatches/index.js';

const html = `
<header class="page-intro">
    <h1 data-localize="colorsTitle">Colours</h1>
    <p data-localize="colorsIntro"></p>
    <p class="mode-note" role="status"></p>
</header>

<section class="section">
    <h2 data-localize="surfacesTitle">Surfaces</h2>
    <p class="section-note" data-localize="surfacesNote"></p>
    <c-swatches data-group="surfaces"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="textTitle">Text</h2>
    <p class="section-note" data-localize="textNote"></p>
    <c-swatches data-group="text"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="accentsTitle">Accents</h2>
    <p class="section-note" data-localize="accentsNote"></p>
    <c-swatches data-group="accents"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="statesTitle">States</h2>
    <p class="section-note" data-localize="statesNote"></p>
    <c-swatches data-group="states"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="linesTitle">Lines and focus</h2>
    <p class="section-note" data-localize="linesNote"></p>
    <c-swatches data-group="lines"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="gradientsTitle">Gradients</h2>
    <p class="section-note" data-localize="gradientsNote"></p>
    <c-swatches data-group="gradients"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="shadowsTitle">Shadows</h2>
    <c-swatches data-group="shadows"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="radiiTitle">Corners</h2>
    <c-swatches data-group="radii"></c-swatches>
</section>

<section class="section">
    <h2 data-localize="spacingTitle">Spacing</h2>
    <c-swatches data-group="spacing"></c-swatches>
</section>
`;

export default html;
