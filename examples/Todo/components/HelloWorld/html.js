const html = `
<div>
    <span data-localize="helloWorldIntro">This is Hello World component!</span>
    <button id="helloWorldButton" type="button" data-localize="helloWorldButton">Click me!</button>
</div>
<dialog aria-labelledby="helloWorldTitle">
    <form method="dialog">
        <h2 id="helloWorldTitle" data-localize="helloWorldTitle">Hello World!</h2>
        <p data-localize="helloWorldDialogText">The component's helloWorld() method opened this dialog.</p>
        <div class="dialog-actions">
            <button class="primary" autofocus data-localize="closeButton">Close</button>
        </div>
    </form>
</dialog>
`;

export default html;