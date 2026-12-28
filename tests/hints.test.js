import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, initialState } from '../src/engine.js';
import { agenda } from '../src/scenario.js';
import { planStart } from '../src/plan.js';

const story = JSON.parse(readFileSync(new URL('../src/story-data.json', import.meta.url), 'utf8'));

function session(checkpoint) {
  let state = { ...initialState(), agent: 'Север' };
  function act(action, value, field) {
    state = advance(state, { action, value, field }, story);
    return state;
  }
  function ask(expected, view) {
    const before = state;
    const after = act('station-hint', view);
    const line = after.log.at(-1);
    assert.equal(after.log.length, before.log.length + 1, checkpoint);
    assert.equal(line.agent, 'Дайл');
    assert.equal(line.channel, 'Инкогнито');
    assert.equal(line.direction, 'hint');
    assert.match(line.message, /^Агент Север, .+/u);
    assert.match(line.message, expected);
    // Подсказка не должна подменять выбор игрока или отмечать предмет осмотренным.
    assert.deepEqual(after, { ...before, log: [...before.log, line], lastHint: after.lastHint });
  }
  act('jump', checkpoint);
  return { act, ask };
}

test('лампочка работает многократно на каждом задании станции с четвёртого до плана включительно', () => {
  for (let step = 3; step <= 10; step++) {
    const { ask } = session('step' + step);
    for (let i = 0; i < 5; i++) ask(/Север/);
  }
});

test('камера, жгут, выделенный провод и готовая схема требуют разных советов', () => {
  const { act, ask } = session('step3');
  ask(/камер/);
  act('connect-camera');
  ask(/Снять старый жгут/);
  act('remove-loom');
  ask(/треугольник/, 'line2');
  act('field', 'square', 'line1');
  ask(/провод 1.*круг/);
  act('field', 'circle', 'line1');
  act('field', 'triangle', 'line2');
  act('field', 'square', 'line3');
  ask(/Передать схему/);
});

test('у сейфа Дайл различает расчёт доставки, отмену и осмотр креплений', () => {
  const { act, ask } = session('step4');
  ask(/Открыть сейф/);
  act('open-safe');
  ask(/склад/);
  act('catalog');
  ask(/доставк/);
  ask(/лот В/);
  act('pick', 'b');
  act('invoice');
  ask(/не хватает/);
  act('pick', 'c');
  act('invoice');
  ask(/Заказать привод/);
  act('check');
  ask(/накладн|заказ|штамп/, 'pending');
  ask(/ящик/, 'cancelled');
  act('toolbox');
  ask(/Повернуть/);
  ask(/третий привод/);
  act('pick', 'right');
  ask(/поверните/);
  act('flip');
  ask(/Установить/);
});

test('доступ к совету сохраняется на полке, в открытом томе и после снятия ярлычка', () => {
  const { act, ask } = session('step6');
  ask(/К журналам/);
  act('books');
  ask(/074.*30 декабря/, 'shelf');
  ask(/том III/, 'shelf');
  act('book', 'a');
  ask(/уголок/, 'a');
  act('lift-label');
  ask(/041/, 'a');
  ask(/откройте том/, 'shelf');
  act('book', 'b');
  ask(/29 декабря/, 'b');
  act('book', 'c');
  ask(/Подтвердить время/, 'c');
});

test('кассеты, пульт, запись и кадр для отчёта составляют непрерывную цепочку подсказок', () => {
  const { act, ask } = session('step7');
  ask(/Начало/, 'd30');
  ask(/Продолжение/, 'd31');
  act('place-reel', 0, 'd31');
  act('place-reel', 1, 'd30');
  ask(/перепутаны/);
  act('place-reel', 0, 'd30');
  ask(/Воспроизвести/);
  act('check');
  ask(/Взять управление/);
  act('local-control');
  ask(/00:00/);
  act('seek-tape', 0);
  ask(/Соединить записи/);
  act('check');
  ask(/рукав/, 'watching');
  ask(/К отчёту/, 'watched');
  act('open-report');
  ask(/мастер/);
  ask(/02/);
  act('evidence', 'quit', 'claim');
  act('evidence', 'ok', 'proof');
  ask(/кто/);
  ask(/00:03/);
  act('evidence', 'resume', 'proof');
  ask(/Оспорить отчёт/);
  act('check');
  ask(/Вызвать агента Дайл/);
});

test('Дайл помогает после обрыва связи, при узнавании себя и вплоть до запуска протокола', () => {
  const { act, ask } = session('step9');
  ask(/гнезда.*2/);
  act('transfer-socket', '2');
  ask(/Увеличьте/);
  ask(/124 кГц/);
  act('transfer-frequency', 125);
  ask(/Уменьшите/);
  act('transfer-frequency', 124);
  ask(/Держите кнопку/);
  act('transfer-cancel');
  ask(/гнезда.*2/);
  act('transfer-socket', '2');
  act('transfer-frequency', 124);
  ask(/Держите кнопку/);
  act('transfer-hold');
  ask(/Подтвердить связь/);
  assert.equal(act('check').screen, 'identity');
  ask(/Подтвердите личность/);
  act('recognize');
  ask(/Передать моё досье/);
  act('submit-dossier');
  ask(/вашем столбце.*9:00/);
  for (const [lane, { agent }] of agenda.entries()) {
    const column = [...planStart[lane]];
    for (let row = 0; row < column.length; row++) {
      const from = column.indexOf(String(row));
      if (from === row) continue;
      act('swap-plan', [from, row], agent);
      [column[row], column[from]] = [column[from], column[row]];
      if (lane === 0 && row === 0) ask(/моём столбце.*9:00/);
    }
  }
  ask(/Запустить план/);
  assert.equal(act('check').screen, 'result');
  ask(/Запустить протокол/);
  const unpack = act('activate');
  assert.equal(unpack.screen, 'unpack');
  assert.deepEqual(act('station-hint'), unpack);
});
