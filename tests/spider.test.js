import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, initialState } from '../src/engine.js';
import { speakerName } from '../src/dialogue.js';

const act = (state, action, value, field) => advance(state, { action, value, field });
const start = () => act(act(initialState(), 'start'), 'signIn', 'Caramel');

function runAlgorithm(state, commands) {
  for (const command of commands) state = act(state, 'order', command);
  return act(state, 'check');
}

function spiderLines(lines) {
  const replies = lines.filter(line => line.agent === 'Паук');
  assert.ok(replies.length, 'Нет реплик Паука');
  for (const line of replies) {
    assert.equal(line.channel, 'Связь объекта');
    assert.equal(speakerName(line), 'Паук');
    assert.doesNotMatch(line.message, /Caramel|Дайл|Хома|001|\{позывной\}/i);
  }
  return replies;
}

test('первое подключение и отладочный переход показывают односторонний видеовызов Паука', () => {
  const before = act(start(), 'jump', 'step1');
  assert.ok(!before.log.some(line => line.agent === 'Паук'));
  const normal = runAlgorithm(before, ['session', 'fetch', 'unpack', 'display']);
  const debug = act(start(), 'jump', 'algorithm');
  for (const { log, phase, callAt } of [normal, debug]) {
    assert.equal(phase, 1);
    const [first] = spiderLines(log);
    assert.equal(log[callAt], first);
    const intro = log[callAt - 1];
    assert.equal(intro.agent, 'Система');
    assert.doesNotMatch(intro.message, /позывн/i);
    assert.match(intro.message, /отправитель.*Паук/iu);
    assert.doesNotMatch(intro.message, /УРВВ|Локалхост/iu);
    for (const word of [/входящ/i, /односторонн/i, /видеовызов/i]) {
      assert.match(intro.message, word);
    }
    assert.equal(first.direction, 'spider-call');
    assert.match(first.message, /крысы/i);
    assert.equal(log[callAt + 1].agent, 'Дайл');
    assert.equal(log[callAt + 1].channel, 'Инкогнито');
    assert.match(log[callAt + 1].message, /Паук.*повреждённый.*проверьте/iu);
    assert.equal(speakerName({ ...first, channel: 'Общий канал' }), 'Агент Паук');
  }
});

test('перед резервным питанием Паук ещё не знает, кто подключился к архиву', () => {
  const before = act(start(), 'jump', 'algorithm');
  const after = act(act(before, 'move-order', 2, 'verify'), 'check');
  assert.equal(after.step, 2);
  assert.equal(after.callAt, null);
  const replies = spiderLines(after.log.slice(before.log.length));
  assert.match(replies.map(line => line.message).join(' '), /до архива.*кто вы такие/i);
  assert.ok(replies.every(line => line.direction !== 'spider-call'));
});

test('при отмене заказа, перемотке, чтении отчёта и настройке связи Паук не называет агентов и номер объекта', () => {
  for (const checkpoint of ['step5', 'step7', 'calendar', 'step8', 'step9']) {
    let state = act(start(), 'jump', checkpoint);
    if (checkpoint === 'step7') {
      for (const [slot, id] of ['d30', 'd31'].entries()) {
        state = act(state, 'place-reel', slot, id);
      }
      assert.ok(!state.log.some(line => line.agent === 'Паук'));
      state = act(state, 'check');
    }
    if (state.step === 7) {
      assert.equal(state.phase, 1);
      assert.equal(state.values.minute, 4);
      assert.deepEqual(state.order, ['d30', 'd31']);
    }
    if (checkpoint === 'step9') {
      state = act(state, 'transfer-socket', '2');
      state = act(state, 'transfer-frequency','124');
    }
    spiderLines(state.log);
  }
});
