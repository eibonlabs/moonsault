# Messages Between Apps

Apps shown in a [desktop](Desktop.md) can send each other messages, even when they come from different servers. A sensor manager can tell a map which sensor was selected; a network manager can ask the sensor manager for a sensor's status. Apps are written to use messages: they agree on topics (like `sensors:selected`) and on what the data looks like.

Messages go through the desktop, which passes each one on to the apps that want it. They're sent with the browser's `postMessage`, so they work under a strict Content Security Policy and between origins, and they never go over the network.

To see it working, create a desktop and an app with the demo, open the demo app and another one (the Todo example has the same page) from the desktop, and show the **Messages** page in both.

## In an app

Import `desktop` from `messages.js` where you need it:

```js
import { desktop } from '../../../../lib/messages.js';
```

| | |
| --- | --- |
| `await desktop.ready` | `true` once a desktop has welcomed the app, `false` if it isn't in one (after about 2 seconds, or at once when it isn't in an iframe). |
| `desktop.inWindow` | `true` when the app is in a desktop's window (after `ready`). |
| `desktop.origin` | The desktop's origin, e.g. `https://desktop.example.internal`. |
| `desktop.windowId` | The unique id assigned to this app's window by the desktop (after `ready`), or `null`. |
| `desktop.publish(topic, data)` | Sends data to every *other* app that subscribes to the topic. |
| `desktop.subscribe(topic, callback)` | Calls `callback(data, from, topic)` for each message on the topic. `sensors:*` gets every topic that starts with `sensors:`. Returns a function that stops it. |
| `desktop.handle(topic, handler)` | Answers requests on the topic: `handler(data, from)` returns the answer (or a promise of it); an error it throws goes back to the app that asked. Returns a function that stops it. |
| `await desktop.request(topic, data, { timeout })` | Asks another app (or the desktop) and waits for the answer. Rejects if nothing answers, the answer fails, or it takes longer than `timeout` ms (5000). |
| `desktop.setTitle(title)` | Changes the title of the app's window. |
| `desktop.open(name)` | Asks the desktop to open an app by its name, the same way as choosing it from the launcher: a new window, or its window brought to the front if the app opens in only one (see [The Desktop](Desktop.md#one-window-or-a-new-one-each-time)). |
| `desktop.close()` | Closes the app's window. |

`from` says who sent a message: `{ app, title, origin, windowId }`, where `app` is the app's name in the desktop and `origin` is the server it came from.

Everything is safe to call when the app isn't in a desktop: `publish`, `setTitle`, `open`, and `close` do nothing (and resolve to `false`), subscriptions simply never get messages, and `request` rejects. So the same app works on its own and in a desktop.

### Topics and data

- Topics are letters, numbers, and `. : _ - /`, up to 200 characters. Start them with what they're about, like `sensors:selected` or `network:status`, so apps can subscribe to a group with `sensors:*`.
- Data can be anything `postMessage` can copy: objects, arrays, strings, numbers, dates, `Map`, `Set`, ... but not functions or elements.
- Treat data from other apps like any other input: check it, and show it with `textContent`, never `innerHTML`.

### A component that listens

Subscribe while the component is in the page, and stop when it's removed:

```js
import { desktop } from '../../../../lib/messages.js';

customElements.define('c-sensor-map', class extends HTMLElement {
    #stop = [];

    connectedCallback() {
        // here, before the buildComponent check, so it starts again if the component is moved
        this.#stop = [
            desktop.subscribe('sensors:selected', (data) => this.showSensor(String(data?.id ?? ''))),
            desktop.handle('map:center', () => this.center()),
        ];
        if (!buildComponent(html, css, this)) {
            return;
        }
        // one-time setup
    }

    disconnectedCallback() {
        this.#stop.forEach((stop) => stop());
    }
});
```

## Requests

When several apps answer the same topic, the desktop asks the one that was opened first. An app never gets its own requests. If no app answers a topic, the desktop can (see below); otherwise the request fails with "Nothing in the desktop answers ...".

The desktop app answers one topic itself: `desktop:apps`, the apps it can open (`[{ name, title, description }]`).

```js
const apps = await desktop.request('desktop:apps');
```

## In the desktop

The desktop app does this already (in `pages/Desktop/index.js`). To pass messages in your own page with an `<m-desktop>`:

```js
import { MessageHub } from '../../../../lib/messages.js';

const hub = new MessageHub(desktopElement, { openApp: (name, fromWindow) => { /* open it */ } });
hub.start();

hub.subscribe('sensors:*', (data, from) => { ... });   // the desktop listens too
hub.publish('desktop:theme', { dark: true });           // to the apps
hub.handle('desktop:user', () => ({ name: 'Operator' })); // answers when no app does
hub.stop();
```

## Safety

- **The desktop only accepts messages from its own windows:** the iframe a message came from must be in one of its windows, and the message must come from the origin that iframe was opened with. If an app's iframe goes to another site, its messages are ignored.
- **An app only accepts messages from the desktop that welcomed it** (its parent page, from that origin).
- **What an app can do:** send and receive messages, set its own window's title, ask for an app to be opened, and close its own window. It can't reach other windows or the desktop's page.
- **Choosing the desktop:** an app talks to whatever desktop shows it. To allow only your desktop, set `desktopOrigins` in the app's `config.js` (`desktopOrigins: ['https://desktop.example.internal']`), and only let that desktop show the app at all with `frame-ancestors` (see [The Desktop](Desktop.md#apps-on-other-servers)).
- **Apps from the desktop's own server** share its origin, so messages don't keep them apart: they could reach each other directly. Messages are a way for apps to work together, not a security boundary between them. Apps on other servers are kept apart by the browser, and messages are the only way they can talk. See [Keeping apps apart](Desktop.md#keeping-apps-apart).
- An app sandboxed without `allow-same-origin` has no origin of its own (`"null"`); the desktop still only talks to that one iframe.
