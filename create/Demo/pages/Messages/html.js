const html = `
<h3>Messages</h3>
<p class="messages-status">
    This app isn't in a desktop. To try messages, create a desktop (node create app Desktop --desktop),
    open two apps that have this page from its launcher, and show this page in both.
</p>
<form class="messages-form">
    <label>Message <input name="text" maxlength="200" autocomplete="off" required></label>
    <button type="submit">Send to the other apps</button>
</form>
<p>
    <button type="button" class="messages-ask">Ask another app who it is</button>
    <button type="button" class="messages-rename">Put the last message in this window's title</button>
</p>
<ul class="messages-list"></ul>
`;

export default html;
