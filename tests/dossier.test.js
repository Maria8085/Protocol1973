import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, dossierReminder, dossierStatus, initialState } from '../src/engine.js';

const story = JSON.parse(readFileSync(new URL('../src/story-data.json', import.meta.url), 'utf8'));
const act = (state, action, value, field) => advance(state, { action, value, field }, story);
const hidden = { visible: false, unread: 0 };
const visible = unread => ({ visible: true, unread });

test('при прохождении и переходе к заданию 2 папка появляется вместе с репликой Хомы', () => {
  const signedIn = act(act(initialState(), 'start'), 'signIn', 'Маяк');
  let state = act(act(signedIn, 'arrival'), 'game');
  for (const id of [...'ABCGHF', 'end']) state = act(state, 'node', id);
  assert.deepEqual(dossierStatus(state, state.log.length), hidden);
  const normal = act(state, 'check');
  const debug = act(signedIn, 'jump', 'step1');
  for (const current of [normal, debug]) {
    assert.equal(current.agent, 'Маяк');
    const lines = current.log.slice(-6);
    assert.deepEqual(lines.map(line => line.agent), ['Система', current.agent, 'Хома', 'Дайл', 'Хома', 'Дайл']);
    assert.match(lines[0].message, /первый файл досье Объекта 001/);
    assert.equal(lines[1].player, true);
    assert.equal(lines[1].message, 'Агент Хома, а что это за досье?');
    assert.match(lines[2].message, /^Сама пока изучаю\. Агент Маяк, вывожу вам папку/i);
    assert.match(lines[3].message, /УРВВ/);
    assert.match(lines[4].message, /Агент Маяк.*первую страницу.*архив.*склада/iu);
    assert.match(lines[5].message, /команд.*Агент Маяк.*по порядку/iu);
    const before = current.log.length - lines.length;
    for (let i = 0; i <= lines.length; i++) {
      assert.deepEqual(dossierStatus(current, before + i), i < 3 ? hidden : visible(1));
    }
  }
  assert.deepEqual(debug.log.slice(-6).map(line => line.message), normal.log.slice(-6).map(line => line.message));
});

test('при чтении учитываются только разные открытые файлы, возврат к началу сбрасывает отметки', () => {
  let state = act(initialState(), 'jump', 'step4');
  assert.deepEqual(dossierStatus(state, state.arrivedThrough), visible(4));
  for (const [index, count] of [[3, 3], [3, 3], [-1, 3], [4, 3], [1.5, 3], [1, 2], [0, 1], [2, 0]]) {
    state = act(state, 'read-file', index);
    assert.deepEqual(dossierStatus(state, state.log.length), visible(count));
  }
  state = act(state, 'jump', 'title');
  assert.deepEqual(dossierStatus(state, 0), hidden);
  state = act(state, 'jump', 'step4');
  assert.deepEqual(dossierStatus(state, state.arrivedThrough), visible(4));
});

test('восстановление проводки добавляет два непрочитанных файла и сохраняет старые отметки', () => {
  let state = act(initialState(), 'jump', 'step3');
  state = act(state, 'read-file', 0);
  assert.deepEqual(dossierStatus(state, state.log.length), visible(1));
  state = act(state, 'connect-camera');
  state = act(state, 'remove-loom');
  for (const [field, value] of Object.entries({ line1: 'circle', line2: 'triangle', line3: 'square' })) {
    state = act(state, 'field', value, field);
  }
  state = act(state, 'check');
  assert.deepEqual(dossierStatus(state, state.log.length), visible(3));
  assert.ok(state.log.some(line => line.agent === 'Дайл' && /УРВВ.*номер операции/iu.test(line.message)));
  for (const [index, count] of [[0, 3], [2, 2], [3, 1]]) {
    state = act(state, 'read-file', index);
    assert.deepEqual(dossierStatus(state, state.log.length), visible(count));
  }
});

test('агенты напоминают об определённых файлах один раз и только до их прочтения', () => {
  for (const [step, file, agent] of [['step4', 3, 'Дайл'], ['step7', 6, 'Хома']]) {
    const start = act({ ...initialState(), agent: 'Маяк' }, 'jump', step);
    assert.equal(dossierReminder({ ...start, debug: true }), null);
    assert.equal(dossierReminder({ ...start, phase: 1 }), null);
    const read = act(start, 'read-file', file);
    assert.equal(dossierReminder(read), null);
    assert.equal(act(read, 'dossier-reminder').log.length, read.log.length);
    const remind = act(start, 'dossier-reminder');
    assert.equal(remind.log.at(-1).agent, agent);
    assert.match(remind.log.at(-1).message, /^Агент Маяк, .*досье/);
    assert.equal(dossierReminder(remind), null);
    assert.equal(act(remind, 'dossier-reminder').log.length, remind.log.length);
    assert.equal(dossierReminder(act(remind, 'jump', step)).agent, agent);
  }
});

test('просмотр плёнки не прерывается напоминанием, отчёт добавляет один непрочитанный файл', () => {
  const footage = act(initialState(), 'jump', 'footage');
  assert.equal(dossierReminder(footage), null);
  assert.equal(act(footage, 'dossier-reminder').log.length, footage.log.length);
  const read = act(footage, 'read-file', 6);
  assert.deepEqual(dossierStatus(read, read.log.length), visible(6));
  const report = act(read, 'open-report');
  assert.deepEqual(dossierStatus(report, report.log.length), visible(7));
  assert.ok(report.readFiles.has(6));
});

test('до узнавания Дайл один раз напоминает о непрочитанных записях, после узнавания молчит', () => {
  const identity = act({ ...initialState(), agent: 'Маяк' }, 'jump', 'identity');
  assert.equal(identity.screen, 'identity');
  assert.equal(identity.files, 10);
  assert.equal(dossierReminder({ ...identity, debug: true }), null);
  for (const unread of [0, 9]) {
    let current = identity;
    for (let file = 0; file < 10; file++) {
      if (file !== unread) current = act(current, 'read-file', file);
    }
    assert.equal(dossierReminder(current).agent, 'Дайл');
    const reminded = act(current, 'dossier-reminder');
    assert.equal(reminded.log.length, current.log.length + 1);
    assert.equal(reminded.log.at(-1).agent, 'Дайл');
    assert.match(reminded.log.at(-1).message, /Агент Маяк.*досье/iu);
    assert.equal(dossierReminder(reminded), null);
    assert.deepEqual(act(reminded, 'dossier-reminder'), reminded);
    assert.equal(dossierReminder(act(current, 'read-file', unread)), null);
  }
  const candidate = act(identity, 'recognize');
  assert.equal(candidate.screen, 'candidate');
  for (const after of [candidate, act(identity, 'jump', 'candidate'), act(candidate, 'submit-dossier')]) {
    assert.equal(dossierReminder(after), null);
    assert.deepEqual(act(after, 'dossier-reminder'), after);
  }
});

