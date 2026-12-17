# src/lib/message-protocol.js

[API reference](Home.md) › Framework

The messages that apps in windows and the desktop send each
other with `postMessage` (see messages.js). Pure functions (no DOM), so
they can be tested in Node.

Every message is an object with `moonsault: PROTOCOL` and a `type`. From an
app to the desktop: `hello`, `subscribe`, `unsubscribe`, `handle`,
`unhandle`, `publish`, `request`, `response`, `title`, `open`, `close`.
From the desktop to an app: `welcome`, `message`, `request`, `response`.

## Exports

### `PROTOCOL`

Marks moonsault's messages, so other messages sent to the page are ignored.

<sub>`src/lib/message-protocol.js:14`</sub>

### `MAX_TOPIC`

Longest topic (characters).

<sub>`src/lib/message-protocol.js:17`</sub>

### `isValidTopic(topic, [options])`

Checks a topic: letters, numbers, and `.:_-/`, e.g. `sensors:temperature`.
Subscriptions can end in `*` to match every topic that starts the same way.

| Parameter | Type | Description |
| --- | --- | --- |
| `topic` | `*` |  |
| `options` (optional) | `object` |  |
| `options.pattern` (optional) | `boolean` | Allow a `*` at the end. |

**Returns** `boolean`

<sub>`src/lib/message-protocol.js:34`</sub>

### `topicMatches(pattern, topic)`

Whether a subscription matches a topic: the same, or a pattern ending in
`*` that the topic starts with (`sensors:*` matches `sensors:temperature`;
`*` matches everything).

| Parameter | Type | Description |
| --- | --- | --- |
| `pattern` | `string` |  |
| `topic` | `string` |  |

**Returns** `boolean`

<sub>`src/lib/message-protocol.js:48`</sub>

### `isValidMessage(message)`

Checks that something received with postMessage is one of moonsault's
messages, with the fields its type needs. Anything else is ignored.

| Parameter | Type | Description |
| --- | --- | --- |
| `message` | `*` |  |

**Returns** `boolean`

<sub>`src/lib/message-protocol.js:57`</sub>

## Inside the module

### `TOPIC_TYPES`

Types that need a topic.

<sub>`src/lib/message-protocol.js:23`</sub>
