const html = `
<div>
    This is Hello World component!
    <button id="helloWorldButton">Click me!</button>
</div>
<dialog aria-labelledby="helloWorldTitle">
    <form method="dialog">
        <h2 id="helloWorldTitle">Hello World!</h2>
        <p>The component's helloWorld() method opened this dialog.</p>
        <div class="dialog-actions">
            <button class="primary" autofocus>OK</button>
        </div>
    </form>
</dialog>
`;

export default html;