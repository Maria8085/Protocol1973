import test from 'node:test';
import assert from 'node:assert/strict';
import { transferAction } from '../src/transfer.js';

function station() {
  const state = { phase: 0, values: {}, notice: '' };
  const log = [];
  const events = {
    speak: (agent, text) => log.push([agent, text]),
    external: text => log.push(['Паук', text]),
    player: text => log.push(['Игрок', text]),
    system: text => log.push(['Система', text]),
  };
  const act = (type, value) => transferAction(state, type, value, events);
  return { state, log, act };
}

test('нужно совместить оба показания, ответить Дайл и отдельно подтвердить приём', () => {
  const { state, log, act } = station();
  assert.equal(act('transfer-hold'), false);
  act('transfer-socket', '1');
  act('transfer-frequency', '124');
  assert.equal(act('check'), false);
  act('transfer-frequency', '123');
  act('transfer-socket', '2');
  assert.equal(state.phase, 0);
  assert.equal(log.length, 0);
  assert.equal(act('transfer-frequency', '124'), false);
  assert.equal(state.phase, 1);
  assert.equal(log.at(-1)[0], 'Паук');
  assert.match(log.at(-1)[1], /отменили/);
  assert.equal(act('check'), false);
  assert.equal(act('transfer-hold'), false);
  assert.equal(state.phase, 2);
  assert.deepEqual(log.slice(-2).map(([agent]) => agent), ['Игрок', 'Дайл']);
  assert.equal(act('check'), true);
});

test('при повторной синхронизации Дайл видит зелёный сигнал, Паук не повторяет ложную отмену', () => {
  const { state, log, act } = station();
  act('transfer-socket', '2');
  act('transfer-frequency', '124');
  assert.equal(log.at(-1)[0], 'Паук');
  assert.equal(act('transfer-cancel'), false);
  assert.equal(state.phase, 0);
  assert.deepEqual(state.values, {});
  assert.equal(act('check'), false);
  act('transfer-frequency', '124');
  act('transfer-socket', '2');
  assert.equal(state.phase, 1);
  assert.equal(log.filter(([agent]) => agent === 'Паук').length, 1);
  assert.equal(log.at(-1)[0], 'Дайл');
  assert.match(log.at(-1)[1], /зел[её]н/iu);
  assert.equal(act('check'), false);
  act('transfer-hold');
  assert.equal(log.at(-2)[0], 'Игрок');
  assert.match(log.at(-2)[1], /сигнал.*кнопк/iu);
  assert.equal(act('check'), true);
});
