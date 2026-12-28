import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, initialState } from '../src/engine.js';

const act = (state, action, value) => advance(state, { action, value });
const jump = step => act(act(initialState(), 'signIn', 'Полярник'), 'jump', 'step' + step);
const dialogue = state => state.log.slice(state.arrivedThrough).map(line => line.message).join(' ');

function expectStep(state, step, files, phase = 0) {
  assert.equal(state.screen, 'game');
  assert.equal(state.step, step);
  assert.equal(state.files, files);
  assert.equal(state.phase, phase);
}

function openCatalog() {
  const start = jump(4);
  expectStep(start, 4, 4);
  const opened = act(start, 'open-safe');
  expectStep(opened, 4, 4, 1);
  const catalog = act(opened, 'catalog');
  expectStep(catalog, 4, 4, 2);
  return catalog;
}

test('у щитка обсуждают временную замену проводов и сейф без вмешательства Паука', () => {
  const state = act(jump(3), 'connect-camera');
  expectStep(state, 3, 2);
  const text = dialogue(state);
  assert.ok(!state.log.some(line => line.agent === 'Паук'));
  assert.doesNotMatch(text, /ст[её]рт|ст[её]рл|стер[её]т|метк[^.?!]*(?:не хватает|пропал|исчез)|нет метк/iu);
  assert.match(text, /временн|на время/iu);
  assert.match(text, /провод|кабел/iu);
  assert.match(text, /сейф/iu);
});

test('расчёт доставки привязан к лоту, чужой расчёт не позволяет оформить заказ', () => {
  const catalog = openCatalog();
  for (const id of ['a', 'b', 'c']) {
    const picked = act(catalog, 'pick', id);
    expectStep(act(picked, 'check'), 4, 4, 2);
    const priced = act(picked, 'invoice');
    assert.deepEqual(priced.inspected, new Set([id]));
    if (id !== 'c') {
      expectStep(act(act(priced, 'pick', 'c'), 'check'), 4, 4, 2);
    }
  }
});

test('неисправный и слишком дорогой модули отклоняются, лот В открывает пятый файл', () => {
  let state = openCatalog();
  for (const [id, reason] of [
    ['a', /сломан|неисправ|нерабоч|не работает|ремонт|запчаст|полом|дефект/iu],
    ['b', /бюджет|лимит|дорог|дороже|не хват|превыш|перерасход|не уклад/iu],
  ]) {
    state = act(act(state, 'pick', id), 'invoice');
    const retry = act(state, 'check');
    expectStep(retry, 4, 4, 2);
    const replies = retry.log.slice(state.log.length).map(line => line.message);
    assert.match([retry.notice, ...replies].join(' '), reason);
    state = retry;
  }
  const priced = act(act(state, 'pick', 'c'), 'invoice');
  assert.deepEqual(priced.inspected, new Set(['a', 'b', 'c']));
  const result = act(priced, 'check');
  expectStep(result, 5, 5);
  assert.equal(result.inspected.size, 0);
  assert.ok(result.log.slice(priced.log.length).some(line => line.agent === 'Паук'));
});

test('Паук видит заявку, но не позывные, затем открывается ящик с деталями', () => {
  const state = jump(5);
  expectStep(state, 5, 5);
  const replies = state.log.slice(state.arrivedThrough).filter(line => line.agent === 'Паук');
  assert.match(replies.map(line => line.message).join(' '), /заявк|заказ/iu);
  for (const line of replies) {
    assert.equal(line.channel, 'Связь объекта');
    assert.doesNotMatch(line.message, /Полярник|Дайл|Хома|001|\{позывной\}/iu);
  }
  expectStep(act(state, 'toolbox'), 5, 5, 1);
});

test('только осмотр обратной стороны правого модуля позволяет забрать носитель', () => {
  let state = act(jump(5), 'toolbox');
  for (const id of ['left', 'middle', 'right']) {
    const picked = act(state, 'pick', id);
    expectStep(act(picked, 'check'), 5, 5, 1);
    const flipped = act(picked, 'flip');
    assert.ok(flipped.inspected.has(id));
    state = act(flipped, 'check');
    if (id !== 'right') expectStep(state, 5, 5, 1);
  }
  expectStep(state, 6, 6);
  assert.equal(state.inspected.size, 0);
});

test('время сеанса № 074 ищут для просмотра записи ремонта стенда', () => {
  const start = jump(6);
  expectStep(start, 6, 6);
  const text = dialogue(start);
  assert.match(text, /074/);
  assert.doesNotMatch(text, /заключени/iu);
  assert.match(text, /камер/iu);
  assert.match(text, /стенд/iu);
  assert.match(text, /ремонт|чини|почин|восстанов/iu);
  assert.match(text, /врем[яе]|во сколько|когда|час|23[:.]58/iu);
  const books = act(start, 'books');
  expectStep(books, 6, 6, 1);
  for (const id of ['a', 'b', 'c']) {
    const selected = act(books, 'book', id);
    assert.ok(selected.inspected.has(id));
    const result = act(selected, 'check');
    if (id === 'c') expectStep(result, 7, 7);
    else expectStep(result, 6, 6, 1);
  }
});

test('отладочный переход сбрасывает расчёты, выбор детали и открытые справочники', () => {
  const priced = act(act(openCatalog(), 'pick', 'c'), 'invoice');
  const flipped = act(act(act(jump(5), 'toolbox'), 'pick', 'right'), 'flip');
  const book = act(act(jump(6), 'books'), 'book', 'c');
  for (const previous of [priced, flipped, book]) {
    assert.ok(previous.inspected.size);
    for (const step of [4, 5, 6]) {
      const state = act(previous, 'jump', 'step' + step);
      expectStep(state, step, step);
      assert.equal(state.inspected.size, 0);
      assert.equal(state.values.pick, undefined);
      assert.equal(state.agent, 'Полярник');
    }
  }
});
