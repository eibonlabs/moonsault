import '../../components/Swatches/index.js';

const html = `
<header class="page-intro">
    <h1 data-localize="typographyTitle">Typography</h1>
    <p data-localize="typographyIntro"></p>
</header>

<section class="section">
    <h2 data-localize="headingsTitle">Headings</h2>
    <div class="panel specimen-headings">
        <h1 data-localize="headingOne">Heading one</h1>
        <h2 data-localize="headingTwo">Heading two</h2>
        <h3 data-localize="headingThree">Heading three</h3>
        <h4 data-localize="headingFour">Heading four</h4>
    </div>
</section>

<section class="section">
    <h2 data-localize="textElementsTitle">Text</h2>
    <div class="panel text-specimen">
        <p>
            <span data-localize="proseStart"></span>
            <a href="#/forms" data-localize="proseLink"></a><span data-localize="proseMiddle"></span>
            <strong data-localize="proseStrong"></strong><span data-localize="proseEnd"></span>
        </p>
        <p>
            <em data-localize="proseEmphasis"></em>
            <mark data-localize="proseMark"></mark>
            <small data-localize="proseSmall"></small>
        </p>
        <p>
            <span data-localize="proseCode"></span> <code>var(--m-accent)</code>.
            <span data-localize="proseKeys"></span> <kbd>Ctrl</kbd> + <kbd>K</kbd>.
        </p>
        <blockquote data-localize="quote"></blockquote>
        <hr>
        <div class="lists">
            <ul>
                <li data-localize="listOne"></li>
                <li data-localize="listTwo"></li>
                <li data-localize="listThree"></li>
            </ul>
            <ol>
                <li data-localize="stepOne"></li>
                <li data-localize="stepTwo"></li>
                <li data-localize="stepThree"></li>
            </ol>
            <dl>
                <dt data-localize="termTheme"></dt>
                <dd data-localize="definitionTheme"></dd>
                <dt data-localize="termToken"></dt>
                <dd data-localize="definitionToken"></dd>
            </dl>
        </div>
    </div>
</section>

<section class="section">
    <h2 data-localize="codeTitle">Code</h2>
    <pre><code>/* app.css: a different accent for this app only */
:root {
    --m-accent: #0a8f6a;
}

c-order-summary {
    padding: var(--m-space-4);
    border: 1px solid var(--m-border);
    background: var(--m-surface);
}</code></pre>
</section>

<section class="section">
    <h2 data-localize="fontsTitle">Fonts</h2>
    <p class="section-note" data-localize="fontsNote"></p>
    <div class="grid fonts">
        <div class="panel">
            <p class="font-name"><code>--m-font</code></p>
            <p class="font-sample" data-localize="pangram"></p>
        </div>
        <div class="panel">
            <p class="font-name"><code>--m-font-mono</code></p>
            <p class="font-sample mono" data-localize="pangram"></p>
        </div>
    </div>
</section>

<section class="section">
    <h2 data-localize="scaleTitle">Sizes</h2>
    <c-swatches data-group="fontSizes"></c-swatches>
</section>
`;

export default html;
