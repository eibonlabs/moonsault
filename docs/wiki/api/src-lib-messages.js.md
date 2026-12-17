# src/lib/messages.js

[API reference](Home.md) › Framework

Messages between apps shown in a desktop's windows, and
between those apps and the desktop. Apps can be on different servers.

**In an app** (shown in a window), use `desktop`:

    import { desktop } from '../../../../lib/messages.js';

    if (await desktop.ready) { ... }                       // in a desktop?
    desktop.publish('sensors:selected', { id: 'S-12' });    // to every app that subscribes
    const stop = desktop.subscribe('sensors:*', (data, from) => { ... });
    desktop.handle('sensors:status', async (data, from) => ({ ok: true }));
    const status = await desktop.request('sensors:status', { id: 'S-12' });
    desktop.setTitle('Sensor S-12');
    desktop.open('NetworkManager');

**In the desktop**, a `MessageHub` passes messages between the windows of
an `<m-desktop>` (the desktop app does this):

    const hub = new MessageHub(desktopElement, { openApp: (name) => ... });
    hub.start();

Messages are sent with `postMessage`. The desktop only accepts messages
from iframes in its windows, from the origin each iframe was opened with,
and an app only accepts messages from the desktop that welcomed it.

## Exports

### `desktop`

The desktop, as seen from an app in one of its windows.

<sub>`src/lib/messages.js:256`</sub>

#### `inWindow` (getter)

True when this app is in a desktop's window (after `ready`).

<sub>`src/lib/messages.js:261`</sub>

#### `origin` (getter)

The desktop's origin, e.g. `https://desktop.example.internal`, or null.

<sub>`src/lib/messages.js:266`</sub>

#### `windowId` (getter)

This window's id in the desktop, or null.

<sub>`src/lib/messages.js:271`</sub>

#### `publish(topic, [data])`

Sends data to every other app that subscribes to the topic. The data
can be anything `postMessage` can copy (no functions or elements).

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `string` | e.g. `sensors:selected`. |
| `data` (optional) | `*` |  |

**Returns** `Promise<boolean>`: False if the app isn't in a desktop.

**Throws** `TypeError`: If the topic isn't valid.

<sub>`src/lib/messages.js:284`</sub>

#### `subscribe(topic, callback)`

Calls back with the data of every message on a topic from other apps.

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `string` | A topic, or a pattern ending in `*`, e.g. `sensors:*`. |
| `callback` | `function(*, {app: string, title: string, origin: string, windowId: string}, string)` | Gets the data, who sent it, and the topic. |

**Returns** `function`: Call it to stop.

**Throws** `TypeError`: If the topic isn't a valid topic or pattern.

<sub>`src/lib/messages.js:298`</sub>

#### `handle(topic, handler)`

Answers requests on a topic from other apps. One handler per topic in
an app; when several apps answer the same topic, the desktop asks the
one that was opened first.

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `string` |  |
| `handler` | `function(*, object): *` | Gets the data and who asked; returns the answer (or a promise of it). An error it throws is passed back to the app that asked. |

**Returns** `function`: Call it to stop answering.

**Throws** `TypeError`: If the topic isn't valid.

<sub>`src/lib/messages.js:330`</sub>

#### `request(topic, [data], [options])`

Asks another app (or the desktop) and waits for the answer.

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `string` |  |
| `data` (optional) | `*` |  |
| `options` (optional) | `object` |  |
| `options.timeout` (optional) | `number` | How long to wait (ms). Default: `5000`. |

**Returns** `Promise<*>`: The answer. Rejects if the app isn't in a desktop, the topic isn't valid, nothing answers the topic, the answer fails, or it takes too long.

<sub>`src/lib/messages.js:357`</sub>

#### `setTitle(title)`

Changes the title of this app's window.

| Parameter | Type | Description |
| --- | --- | --- |
| `title` | `string` |  |

**Returns** `Promise<boolean>`: False if the app isn't in a desktop.

<sub>`src/lib/messages.js:379`</sub>

#### `open(app)`

Asks the desktop to open an app (or bring its window to the front).

| Parameter | Type | Description |
| --- | --- | --- |
| `app` | `string` | The app's name, e.g. `NetworkManager`. |

**Returns** `Promise<boolean>`: False if the app isn't in a desktop.

<sub>`src/lib/messages.js:389`</sub>

#### `close()`

Closes this app's window.

**Returns** `Promise<boolean>`: False if the app isn't in a desktop.

<sub>`src/lib/messages.js:398`</sub>

### class `MessageHub`

Passes messages between the apps in a desktop's windows (iframes opened
with `desktop.open({ url })`), and lets the desktop take part too.

<sub>`src/lib/messages.js:416`</sub>

#### `constructor(desktopElement, [options])`

Makes a hub for a desktop's windows. It only keeps the desktop and the
options: call `start()` to begin passing messages.

| Parameter | Type | Description |
| --- | --- | --- |
| `desktopElement` | `HTMLElement` | The `<m-desktop>`. |
| `options` (optional) | `object` |  |
| `options.openApp` (optional) | `function(string, HTMLElement)` | Opens an app by name when an app asks with `desktop.open(name)`. Gets the name and the asking window. |

<sub>`src/lib/messages.js:438`</sub>

#### `start()`

Starts passing messages.

<sub>`src/lib/messages.js:444`</sub>

#### `stop()`

Stops passing messages.

<sub>`src/lib/messages.js:455`</sub>

#### `publish(topic, [data])`

Sends data to every app that subscribes to the topic, and to the
desktop's own subscribers (`subscribe`).

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `string` |  |
| `data` (optional) | `*` |  |

**Throws** `TypeError`: If the topic isn't valid.

<sub>`src/lib/messages.js:473`</sub>

#### `subscribe(topic, callback)`

Calls back with the data of every message on a topic from the apps.

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `string` | A topic, or a pattern ending in `*`. |
| `callback` | `function(*, object, string)` | Gets the data, who sent it, and the topic. |

**Returns** `function`: Call it to stop.

**Throws** `TypeError`: If the topic isn't a valid topic or pattern.

<sub>`src/lib/messages.js:486`</sub>

#### `handle(topic, handler)`

Answers requests on a topic from the apps, when no app answers it.

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `string` |  |
| `handler` | `function(*, object): *` | Gets the data and who asked; returns the answer. |

**Returns** `function`: Call it to stop answering.

**Throws** `TypeError`: If the topic isn't valid.

<sub>`src/lib/messages.js:503`</sub>

## Inside the module

### `CONNECT_TIMEOUT`

How long an app waits for a desktop to welcome it before deciding it isn't in one (ms).

<sub>`src/lib/messages.js:31`</sub>

### `REQUEST_TIMEOUT`

How long a request waits for an answer by default (ms).

<sub>`src/lib/messages.js:34`</sub>

### `nextId(prefix)`

Makes an id that's different from every other one made on this page.

| Parameter | Type | Description |
| --- | --- | --- |
| `prefix` | `string` | Put in front of the id, e.g. to tell requests from windows. |

**Returns** `string`: The id.

<sub>`src/lib/messages.js:43`</sub>

### `errorMessage(err)`

Gives the text of an error, or of anything else thrown.

| Parameter | Type | Description |
| --- | --- | --- |
| `err` | `*` | What was thrown. |

**Returns** `string`: The error's message, or the value as text.

<sub>`src/lib/messages.js:51`</sub>

### `subscriptions`

topic pattern -> Set of callbacks

<sub>`src/lib/messages.js:65`</sub>

### `handlers`

topic -> handler

<sub>`src/lib/messages.js:67`</sub>

### `pending`

request id -> { resolve, reject, timer }

<sub>`src/lib/messages.js:69`</sub>

### `sendToHost(message)`

Sends a message to the desktop that welcomed this app (adding the protocol marker).

| Parameter | Type | Description |
| --- | --- | --- |
| `message` | `object` | The message, with its type and fields. |

<sub>`src/lib/messages.js:76`</sub>

### `whenConnected(message)`

Sends when connected; waits for the desktop if it may still come.

| Parameter | Type | Description |
| --- | --- | --- |
| `message` | `object` | The message, with its type and fields. |

**Returns** `Promise<boolean>`: True if it was sent, false if the app isn't in a desktop.

<sub>`src/lib/messages.js:86`</sub>

### `allowedDesktop(origin)`

Tells whether the app may talk to a desktop at this origin: any desktop,
unless the app's config.js lists the allowed ones in `desktopOrigins`.

| Parameter | Type | Description |
| --- | --- | --- |
| `origin` | `string` | The desktop's origin. |

**Returns** `boolean`: True if it's allowed.

<sub>`src/lib/messages.js:101`</sub>

### `onWelcome(event)`

Handles a desktop's welcome: the first allowed desktop to welcome the app
becomes the one it talks to, and is told what the app subscribes to and
answers.

| Parameter | Type | Description |
| --- | --- | --- |
| `event` | `MessageEvent` | The welcome message's event. |

<sub>`src/lib/messages.js:113`</sub>

### `onRequest(message)`

Answers a request with the handler for its topic, sending back the result
or the error.

| Parameter | Type | Description |
| --- | --- | --- |
| `message` | `object` | The request. |
| `message.id` | `string` | The request's id, sent back with the answer. |
| `message.topic` | `string` | The topic. |
| `message.data` | `*` | The request's data, passed to the handler. |
| `message.from` | `object` | The app that sent it, passed to the handler. |

**Returns** `Promise<void>`

<sub>`src/lib/messages.js:147`</sub>

### `onResponse(message)`

Settles the pending request that an answer is for (ignored if there's none,
e.g. it timed out).

| Parameter | Type | Description |
| --- | --- | --- |
| `message` | `object` | The answer. |
| `message.id` | `string` | The request's id. |
| `message.result` (optional) | `*` | The result, when it succeeded. |
| `message.error` (optional) | `string` | The error message, when it failed. |

<sub>`src/lib/messages.js:168`</sub>

### `onAppMessage(event)`

Handles a message from the parent window in an app: a welcome, or (from the
desktop that welcomed it) a message for its subscribers, a request, or an
answer.

| Parameter | Type | Description |
| --- | --- | --- |
| `event` | `MessageEvent` | The message's event. |

<sub>`src/lib/messages.js:189`</sub>

### `checkTopic(topic, [options])`

Throws an explanatory error if a topic isn't valid.

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `*` | The topic. |
| `options` (optional) | `object` |  |
| `options.pattern` (optional) | `boolean` | Allows a `*` at the end. Default: `false`. |

**Throws** `TypeError`: If the topic isn't valid.

<sub>`src/lib/messages.js:247`</sub>

### `MAX_TITLE`

Longest window title an app can set.

<sub>`src/lib/messages.js:407`</sub>

### `HUB_REQUEST_TIMEOUT`

How long the desktop keeps track of a request it passed on (ms).

<sub>`src/lib/messages.js:410`</sub>
