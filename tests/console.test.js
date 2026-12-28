import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, initialState } from '../src/engine.js';
import { diagnoseRun, firstRun, restoredRun, powerStatus } from '../src/equipment.js';

const jump = value => advance(initialState(), { action: 'jump', value });

function fill(state, fields) {
  for (const [field, value] of Object.entries(fields)) {
    state = advance(state, { action: 'field', field, value });
  }
  return state;
}

test('для каждого варианта запуска подходит только один порядок, а ошибка указывает первую неверную строку', () => {
  function permutations(keys) {
    if (!keys.length) return [[]];
    return keys.flatMap(key => permutations(keys.filter(k => k !== key)).map(rest => [key, ...rest]));
  }
  assert.deepEqual(permutations(firstRun).filter(order => !diagnoseRun(order, 0)),
    [['session','fetch','unpack','display']]);
  assert.deepEqual(permutations(restoredRun).filter(order => !diagnoseRun(order, 1)),
    [['session','fetch','verify','unpack','display']]);
  assert.equal(diagnoseRun(restoredRun, 1).index, 2);
  assert.equal(diagnoseRun(['fetch','session','unpack','display'], 0).index, 0);
});

test('индикаторы питания и проверка стойки совпадают при любом положении переключателей', () => {
  const choices = ['', 'A', 'B'];
  for (const archive of choices) for (const cool of choices) for (const link of choices) {
    const values = {archive, cool, link};
    const correct = archive === 'A' && cool === 'B' && link === 'B';
    const result = powerStatus(values);
    assert.equal(!result.error, correct);
    assert.equal(advance(fill(jump('step2'), values), {action:'check'}).step, correct ? 3 : 2);
  }
});

test('при исправлении схемы один контакт не может остаться на двух проводах', () => {
  const connected = advance(jump('step3'), {action:'connect-camera'});
  const state = advance(connected, {action:'remove-loom'});
  const wrong = fill(state, {line1:'triangle',line2:'circle',line3:'square'});
  const retry = advance(wrong, {action:'check'});
  assert.equal(retry.step, 3);
  assert.match(retry.notice, /меток/);
  const moved = fill(retry, {line1:'circle'});
  assert.equal(moved.values.line2, undefined);
  assert.equal(moved.values.line3, 'square');
  assert.equal(moved.notice, '');
  const repaired = fill(moved, {line2:'triangle'});
  assert.equal(advance(repaired, {action:'check'}).step, 4);
});

test('алгоритм не дублирует строки, позволяет переставить соседние команды и снять последнюю', () => {
  let state = jump('step1');
  for (const value of ['session', 'fetch', 'unpack', 'display', 'fetch']) {
    state = advance(state, { action: 'order', value });
  }
  assert.deepEqual(state.order, ['session', 'fetch', 'unpack', 'display']);
  state = advance(state, { action: 'move-order', field: 'fetch', value: 'down' });
  assert.deepEqual(state.order, ['session', 'unpack', 'fetch', 'display']);
  state = advance(state, { action: 'move-order', field: 'fetch', value: 'up' });
  assert.deepEqual(state.order, ['session', 'fetch', 'unpack', 'display']);
  state = advance(state, { action: 'undo-order' });
  assert.deepEqual(state.order, ['session', 'fetch', 'unpack']);
  state = advance(state, { action: 'order', value: 'display' });
  assert.equal(advance(state, { action: 'check' }).phase, 1);
});

test('после перегрузки достаточно переключить связь на резерв Б, затем приходит предупреждение о камере', () => {
  let state = fill(jump('step2'), { archive: 'A', cool: 'B', link: 'A' });
  state = advance(state, { action: 'check' });
  assert.equal(state.step, 2);
  assert.equal(state.files, 2);
  const before = state.log.length;
  state = advance(fill(state, { link: 'B' }), { action: 'check' });
  assert.equal(state.step, 3);
  assert.equal(state.files, 2);
  assert.equal(state.cameraConnected, false);
  const transition = state.log.slice(before).map(line => line.message).join(' ');
  assert.match(transition, /Внимание/i);
  assert.match(transition, /камер/i);
  assert.doesNotMatch(transition, /холодильник|(?:две|двух|2)\s+плат|восстанов\S*\s+запис/i);
});

test('для проверки контактов нужна камера Дайл, после ремонта открываются оба технических файла', () => {
  const wiring = jump('step3');
  const contacts = { line1: 'circle', line2: 'triangle', line3: 'square' };
  const blocked = advance(fill(wiring, contacts), { action: 'check' });
  assert.equal(blocked.cameraConnected, false);
  assert.equal(blocked.step, 3);
  assert.equal(blocked.files, 2);
  const connected = advance(blocked, { action: 'connect-camera' });
  assert.equal(connected.cameraConnected, true);
  assert.equal(advance(fill(connected, contacts), {action:'check'}).step, 3);
  const ready = advance(connected, {action:'remove-loom'});
  const repaired = advance(fill(ready, contacts), { action: 'check' });
  assert.equal(repaired.step, 4);
  assert.equal(repaired.files, 4);
});
