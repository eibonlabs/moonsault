// Messages between apps in a desktop (src/lib/message-protocol.js): what the
// desktop and apps accept from postMessage, which anything on the page can send.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { PROTOCOL, MAX_TOPIC, isValidTopic, topicMatches, isValidMessage } = await import('../../src/lib/message-protocol.js');

test('topics: plain names, and patterns ending in * for subscriptions', () => {
    for (const topic of ['sensors:selected', 'demo.message', 'a/b-c_d', 'x']) {
        assert.equal(isValidTopic(topic), true, topic);
    }
    for (const topic of ['', ' ', 'sensors selected', 'a*', '*', '<b>', 'x'.repeat(MAX_TOPIC + 1), 42, null]) {
        assert.equal(isValidTopic(topic), false, String(topic));
    }
    assert.equal(isValidTopic('sensors:*', { pattern: true }), true);
    assert.equal(isValidTopic('*', { pattern: true }), true);
    assert.equal(isValidTopic('a*b', { pattern: true }), false);

    assert.equal(topicMatches('sensors:selected', 'sensors:selected'), true);
    assert.equal(topicMatches('sensors:selected', 'sensors:selected:more'), false);
    assert.equal(topicMatches('sensors:*', 'sensors:temperature'), true);
    assert.equal(topicMatches('sensors:*', 'network:status'), false);
    assert.equal(topicMatches('*', 'anything'), true);
});

test('only moonsault messages with the fields their type needs are accepted', () => {
    const message = (fields) => ({ moonsault: PROTOCOL, ...fields });
    for (const valid of [
        message({ type: 'hello' }),
        message({ type: 'welcome', windowId: 'w1' }),
        message({ type: 'publish', topic: 'a:b', data: { any: 'thing' } }),
        message({ type: 'subscribe', topic: 'a:*' }),
        message({ type: 'request', id: 'r1', topic: 'a:b' }),
        message({ type: 'response', id: 'r1', result: 1 }),
        message({ type: 'title', title: 'New title' }),
        message({ type: 'open', app: 'Todo' }),
        message({ type: 'close' }),
    ]) {
        assert.equal(isValidMessage(valid), true, JSON.stringify(valid));
    }
    for (const invalid of [
        null, 'hello', { type: 'hello' },
        { moonsault: 'other/1', type: 'hello' },
        message({ type: 'eval' }),
        message({ type: 'publish' }),
        message({ type: 'publish', topic: 'a:*' }),
        message({ type: 'request', topic: 'a:b' }),
        message({ type: 'response', result: 1 }),
        message({ type: 'title', title: { toString: () => 'x' } }),
        message({ type: 'open' }),
    ]) {
        assert.equal(isValidMessage(invalid), false, JSON.stringify(invalid));
    }
});
