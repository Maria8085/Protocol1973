import test from 'node:test';
import assert from 'node:assert/strict';
import { signalNodes, adjacent, signalError, signalHint, traceSignal } from '../src/signal.js';

test('усилитель восстанавливает последнее деление, но после обрыва сигнал не возвращается', () => {
  const live = [...'ABCJKL'];
  const lost = [...'ABGH'];
  assert.equal(traceSignal(live).level, 1);
  assert.equal(traceSignal([...live, 'F']).level, 4);
  assert.equal(traceSignal(lost).level, 0);
  const cut = traceSignal([...lost, 'F', 'end']);
  assert.equal(cut.level, 0);
  assert.equal(cut.lost, 3);
  assert.equal(cut.powered.size, 0);
  for (const more of [false, true]) {
    const hint = signalHint(lost, more);
    assert.ok(hint.trim());
    assert.notEqual(hint, signalHint(live, more));
  }
});

test('из 52 маршрутов без повторов только два доставляют сигнал за 8 мс', () => {
  const solutions = [];
  let routes = 0;
  function visit(order, level, delay) {
    const here = order.at(-1) ?? 'start';
    const route = order.join(' → ');
    const trace = traceSignal(order);
    assert.equal(trace.level, level, route);
    assert.equal(trace.delay, delay, route);
    const error = signalError(order);
    // Ни в одной промежуточной точке обрыв или опоздание не должны считаться успехом.
    for (const more of [false, true]) {
      const tip = signalHint(order, more);
      assert.equal(tip.includes('Подключиться'), !error, route);
      assert.equal(tip.includes('Осталась одна миллисекунда'), here === 'F' && level === 4 && delay === 7, route);
      assert.equal(signalHint(['start', ...order], more), tip);
    }
    if (here === 'end' && level > 0 && delay <= 8) {
      assert.equal(error, '', route);
      solutions.push(order.join(''));
    } else {
      assert.ok(error.trim(), route);
    }
    if (here === 'end') {
      routes++;
      return;
    }
    for (const { id } of signalNodes) {
      if (id === 'start' || order.includes(id) || !adjacent(here, id)) continue;
      const amplifier = id === 'C' || id === 'F';
      const next = level === 0 ? 0 : amplifier ? 4 : level - 1;
      const cost = id === 'D' ? 5 : id === 'M' || id === 'H' ? 2 : 1;
      visit([...order, id], next, delay + cost);
    }
  }
  visit([], 4, 0);
  assert.equal(routes, 52);
  assert.deepEqual(solutions.sort(), ['ABCGHFend', 'ABCJKLFend']);
});

test('Дайл помнит первый лишний поворот к M вплоть до сервера', () => {
  for (const steps of ['ABCM', 'ABCMJ', 'ABCMJKL', 'ABCMJKLF', 'ABCMJKLFend']) {
    const order = steps.match(/end|[A-Z]/g);
    for (const more of [false, true]) assert.match(signalHint(order, more), /Нажмите C.*J/, steps);
    if (steps.includes('L')) {
      assert.match(traceSignal(order).loss, /затух.*L.*Нажмите C.*J/);
      assert.doesNotMatch(traceSignal(order).loss, /Нужен усилитель F/);
    }
  }
  assert.match(signalHint([...'AMCJKLF'], true), /Нажмите A.*B/);
  assert.match(signalHint([...'ABCJM'], true), /Нажмите J.*K/);
});
