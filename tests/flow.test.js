import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advance, initialState } from '../src/engine.js';
import { speakerName, withCallSign } from '../src/dialogue.js';
import { agenda } from '../src/scenario.js';
import { planStart } from '../src/plan.js';
import { traceSignal } from '../src/signal.js';
import { arrivalLines, assignment, choices, opening, recordingStart } from '../src/briefing.js';

const story = JSON.parse(readFileSync(new URL('../src/story-data.json', import.meta.url), 'utf8'));

function play() {
  let state = initialState();
  return {
    get state() { return state; },
    act(action, value, field) { state = advance(state, { action, value, field }, story); },
    fill(values) {
      for (const [field, value] of Object.entries(values)) this.act('field', value, field);
    },
    order(values) { for (const value of values) this.act('order', value); },
  };
}

test('звание не дублируется, позывной сохраняется в подсказках и субтитрах', () => {
  const game = play();
  game.act('signIn', 'Агент Север $&');
  game.act('arrival');
  for (const index of arrivalLines.keys()) game.act('arrival-line', index);
  assert.equal(game.state.log.at(-1).message, 'Агент Север $&, ждём сигнал.');
  assert.equal(speakerName(game.state.log.at(-1)), 'Агент Хома');
  game.act('game');
  game.act('signal-hint');
  assert.match(game.state.log.at(-1).message, /^Агент Север \$&, /);
  assert.equal(speakerName(game.state.log.at(-1)), 'Агент Дайл');
  assert.equal(speakerName(game.state.log.find(line => line.player)), 'Агент Север $&');
  assert.equal(speakerName(game.state.log[0]), 'Система');
});

function solveSchedule(game) {
  for (const [index, lane] of agenda.entries()) {
    const cards = [...planStart[index]];
    for (let to = 0; to < cards.length; to++) {
      const from = cards.indexOf(String(to));
      if (from === to) continue;
      game.act('swap-plan', [from, to], lane.agent);
      [cards[from], cards[to]] = [cards[to], cards[from]];
    }
  }
  game.act('check');
}

test('подсказки Дайл зависят от маршрута, возврат к узлу убирает только пройденный после него участок', () => {
  const game = play();
  game.act('jump', 'step0');
  function hint() {
    const before = game.state.log.length;
    game.act('signal-hint');
    assert.ok(game.state.log.length > before);
    assert.equal(game.state.log.at(-1).agent, 'Дайл');
    return game.state.log.at(-1).message;
  }

  const startHint = hint();
  assert.match(startHint, /A/);
  game.act('node', 'F');
  assert.deepEqual(game.state.order, []);
  for (const node of ['A', 'B', 'E']) game.act('node', node);
  assert.equal(game.state.log.at(-1).agent, 'Дайл');
  assert.match(game.state.log.at(-1).message, /тупик|дальше стена/i);
  assert.match(hint(), /постучать/);
  assert.equal(game.state.log.at(-1).direction, 'hint');
  game.act('unroute');
  assert.deepEqual(game.state.order, ['A', 'B']);
  for (const node of ['G', 'H', 'F', 'end']) game.act('node', node);
  game.act('check');
  assert.match(game.state.notice, /затух на узле H.*усилитель C/);
  assert.equal(game.state.files, 0);
  const upperHint = hint();
  assert.notEqual(upperHint, startHint);

  game.act('node', 'B');
  assert.deepEqual(game.state.order, ['A', 'B']);
  for (const node of ['C', 'D', 'F', 'end']) game.act('node', node);
  game.act('check');
  assert.match(game.state.notice, /10 мс/);
  assert.equal(game.state.files, 0);
  const gatewayHint = hint();
  assert.notEqual(gatewayHint, upperHint);
  assert.notEqual(gatewayHint, startHint);
  assert.match(hint(), /J, K и L/);
  assert.deepEqual(game.state.order, ['A', 'B', 'C', 'D', 'F', 'end']);

  game.act('node', 'start');
  assert.deepEqual(game.state.order, []);
  game.act('node', 'A');
  game.act('reset');
  assert.deepEqual(game.state.order, []);
  assert.equal(game.state.step, 0);
  assert.equal(game.state.files, 0);
});

for (const [route, bypass, loss, remaining] of [
  ['ABCGH', 'P', /затух у сервера.*усилитель F/, 2],
  ['ABCJKL', 'N', /затух на узле N.*усилитель F/, 1],
]) {
  test(`после обрыва через ${bypass} можно вернуться к ${route.at(-1)} и подключиться через F`, () => {
    const game = play();
    game.act('jump', 'step0');
    const failed = [...route, bypass, 'end'];
    for (const node of failed) game.act('node', node);
    game.act('check');
    assert.match(game.state.notice, loss);
    assert.equal(game.state.files, 0);
    assert.equal(traceSignal(game.state.order).level, 0);

    // У сервера есть линия к F, но продолжить маршрут с сервера нельзя.
    game.act('node', 'F');
    assert.deepEqual(game.state.order, failed);
    game.act('unroute');
    assert.deepEqual(game.state.order, [...route, bypass]);
    assert.equal(traceSignal(game.state.order).level, remaining - 1);
    game.act('unroute');
    assert.deepEqual(game.state.order, [...route]);
    assert.equal(traceSignal(game.state.order).level, remaining);
    assert.equal(game.state.notice, '');

    game.act('node', 'F');
    game.act('node', 'end');
    assert.equal(game.state.files, 0);
    game.act('check');
    assert.equal(game.state.step, 1);
    assert.equal(game.state.files, 1);
  });
}

test('через M сигнал доходит до сервера за 9 мс и не укладывается в лимит', () => {
  const game = play();
  game.act('jump', 'step0');
  for (const node of [...'AMCGHF', 'end']) game.act('node', node);
  game.act('check');
  assert.match(game.state.notice, /9 мс.*8 мс/);
  assert.equal(game.state.step, 0);
  assert.equal(game.state.files, 0);
  game.act('signal-hint');
  assert.match(game.state.log.at(-1).message, /M.*A/);
});

test('возврат с погасшего F на C сохраняет начало маршрута', () => {
  const game = play();
  game.act('jump', 'step0');
  for (const node of 'ABCMJKLF') game.act('node', node);
  game.act('signal-hint');
  game.act('signal-hint');
  assert.match(game.state.log.at(-1).message, /C.*J/);
  game.act('node', 'C');
  assert.deepEqual(game.state.order, [...'ABC']);
  for (const node of ['G', 'H', 'F', 'end']) game.act('node', node);
  game.act('check');
  assert.equal(game.state.step, 1);
});

test('переходы к узнаванию и результату включают диалог перед нажатием кнопки', () => {
  const game = play();
  game.act('jump', 'identity');
  assert.equal(game.state.screen, 'identity');
  assert.match(game.state.log.at(-2).message, /вентилятор/);
  assert.match(game.state.log.at(-1).message, /в ящике/i);
  game.act('jump', 'result');
  assert.equal(game.state.screen, 'result');
  assert.match(game.state.log.at(-4).message, /Модель смены/);
  assert.match(game.state.log.at(-1).message, /личной почте/);
  assert.equal(game.state.files, 10);
});

test('обычное прохождение от позывного до поздравления', () => {
  const game = play();
  game.act('start');
  game.act('signIn', '<001>');
  assert.equal(game.state.agent, '<001>');
  assert.match(game.state.log[0].message, /Запись переговоров начата/);
  game.act('brief-choice', 'intel');
  game.act('arrival');
  game.act('arrival-line', 0);
  game.act('arrival-line', 0);
  game.act('game');
  const addressed = message => withCallSign(message, game.state.agent);
  assert.deepEqual(game.state.log.slice(0, game.state.arrivedThrough).map(line => line.message), [
    recordingStart,
    ...opening.map(([, message]) => message),
    ...choices.flatMap(([, question, answer]) => answer ? [question, answer] : [question]),
    ...assignment.map(([, message]) => message),
    ...arrivalLines.map(([, , , message]) => message),
  ].map(addressed));
  assert.equal(game.state.log.find(line => line.message === addressed(choices[0][1])).agent, '<001>');
  assert.equal(game.state.log.find(line => line.message === addressed(choices[1][1])).channel, 'Материалы брифинга');
  const [arrival, mission, signal] = game.state.log.slice(game.state.arrivedThrough);
  assert.equal(arrival.agent, '<001>');
  assert.ok(arrival.player);
  assert.match(arrival.message, /Агент Хома.*разовый пропуск.*серверной/);
  assert.equal(mission.agent, 'Хома');
  assert.match(mission.message, /усилителя.*C и F/);
  assert.match(signal.message, /8 мс/);
  game.act('signal-hint');
  const firstHint = game.state.log.at(-1).message;
  assert.match(firstHint, /A/);
  for (const node of ['A', 'B', 'C', 'J', 'K', 'L', 'F', 'end']) game.act('node', node);
  assert.equal(game.state.files, 0);
  assert.equal(game.state.step, 0);
  game.act('check');
  assert.equal(game.state.files, 1);
  assert.equal(game.state.step, 1);
  assert.deepEqual(game.state.order, []);
  assert.match(game.state.log.at(-1).message, /Строки команды перепутаны\. Агент <001>,/);
  assert.ok(game.state.log.some(line => line.agent === 'Дайл' && line.message === firstHint));
  game.order(['session', 'fetch', 'unpack', 'display']);
  game.act('check');
  assert.equal(game.state.phase, 1);
  const spider = game.state.log.findIndex(line => line.agent === 'Паук');
  assert.ok(spider > 0);
  assert.match(game.state.log[spider - 1].message, /Кадр с камеры сохранён/);
  assert.deepEqual(game.state.order, ['session', 'fetch', 'unpack', 'display', 'verify']);
  game.act('move-order', 'up', 'verify');
  game.act('move-order', 'up', 'verify');
  game.act('check');
  game.fill({ archive: 'A', cool: 'B', link: 'B' });
  game.act('check');
  assert.equal(game.state.files, 2);
  game.act('connect-camera');
  game.act('remove-loom');
  game.fill({ line1: 'circle', line2: 'triangle', line3: 'square' });
  game.act('check');
  assert.equal(game.state.files, 4);
  assert.ok(game.state.log.some(line => /бумажную копию запроса УРВВ.*номер операции.*ответ технического архива/iu.test(line.message)));
  assert.ok(game.state.log.some(line => /после аварии.*ответ архива.*Имена удалены/iu.test(line.message)));
  game.act('open-safe');
  game.act('catalog');
  game.act('pick', 'c');
  game.act('invoice');
  game.act('check');
  game.act('toolbox');
  game.act('pick', 'middle');
  game.act('flip');
  game.act('check');
  assert.equal(game.state.step, 5);
  game.act('pick', 'right');
  game.act('check');
  assert.equal(game.state.step, 5);
  game.act('flip');
  game.act('check');
  assert.equal(game.state.files, 6);
  const discovery = game.state.log.findIndex(line => line.player && /Деловая колбаса.*дальше нас/.test(line.message));
  assert.ok(discovery > 0);
  assert.match(game.state.log[discovery+1].message, /испытание по досье.*почему выбрали именно его/iu);
  assert.ok(game.state.log.slice(discovery).some(line => /опись.*на складе есть копии журналов.*кассеты/iu.test(line.message)));
  game.act('books');
  assert.equal(game.state.log.at(-1).direction, 'continuation');
  game.act('book', 'c');
  game.act('check');
  assert.equal(game.state.step, 7);
  assert.equal(game.state.files, 7);
  ['d30', 'd31'].forEach((reel, slot) => game.act('place-reel', slot, reel));
  game.act('check');
  assert.equal(game.state.phase, 1);
  assert.deepEqual(game.state.order, ['d30', 'd31']);
  assert.equal(game.state.values.minute, 4);
  game.act('local-control');
  assert.equal(game.state.values.local, true);
  game.act('seek-tape', 0);
  game.act('check');
  assert.equal(game.state.step, 7);
  assert.equal(game.state.phase, 2);
  assert.equal(game.state.files, 7);
  assert.deepEqual(game.state.order, ['d30', 'd31']);
  assert.equal(game.state.values.minute, 0);
  game.act('open-report');
  assert.equal(game.state.step, 8);
  assert.equal(game.state.phase, 0);
  assert.equal(game.state.files, 8);
  game.act('evidence','quit','claim');
  game.act('evidence','resume','proof');
  game.act('check');
  assert.equal(game.state.files, 9);
  assert.ok(game.state.log.some(line => line.player && /мастер бросил ремонт.*на записи он сам ставит новый вентилятор/iu.test(line.message)));
  assert.ok(!game.state.log.some(line => line.player && /я.*вентилятор.*выбросил|вентилятор.*в ящике/iu.test(line.message)));
  game.act('call-reader');
  assert.equal(game.state.step, 9);
  assert.equal(game.state.phase, 0);
  assert.equal(game.state.files, 10);
  game.act('transfer-socket','2');
  game.act('transfer-frequency','124');
  game.act('transfer-hold');
  game.act('check');
  assert.equal(game.state.screen, 'identity');
  assert.equal(game.state.files, 10);
  assert.match(game.state.log.at(-2).message, /старый вентилятор/iu);
  assert.ok(game.state.log.at(-1).player);
  assert.match(game.state.log.at(-1).message, /разъёмом.*в ящике/iu);
  game.act('recognize');
  assert.equal(game.state.screen, 'candidate');
  game.act('submit-dossier');
  assert.equal(game.state.screen, 'game');
  assert.equal(game.state.step, 10);
  assert.equal(game.state.files, 10);
  solveSchedule(game);
  assert.equal(game.state.screen, 'result');
  const [decoded, meaning, carrier, mail] = game.state.log.slice(-4);
  assert.match(carrier.message, /в кейсе/iu);
  assert.match(decoded.message, /модель смены завершена.*три заявки/iu);
  assert.equal(meaning.agent, 'Хома');
  assert.match(meaning.message, /носитель открылся.*кому отказать/iu);
  assert.match(mail.message, /заключение отправлено.*личной почте.*30 декабря.*Протокол 1973/iu);
  assert.ok(!game.state.log.some(line => line.channel === 'Общий канал'));
  const privateLog = game.state.log.map(line => line.message).join('\n');
  assert.doesNotMatch(privateLog, /100\s*(?:%|процент)|формул\S*\s+счастья/iu);
  game.act('activate');
  for (const [index, [, text]] of story.final.entries()) {
    assert.equal(game.state.screen, 'unpack');
    assert.equal(game.state.finalLine, index);
    assert.equal(game.state.log.at(-1).message, addressed(text));
    game.act('dialog');
  }
  assert.equal(game.state.screen, 'unpack');
  game.act('open-attachment');
  assert.equal(game.state.screen, 'birthday');
  const common = game.state.log.filter(line => line.channel === 'Общий канал');
  assert.deepEqual(common.map(line => line.message), story.final.slice(0, -1).map(([, message]) => addressed(message)));
  const reply = common.find(line => line.player === true && line.agent === '<001>');
  assert.ok(reply);
  assert.match(reply.message, /агент Паук/i);
  const fullLog = game.state.log.map(line => line.message).join('\n');
  assert.doesNotMatch(fullLog, /(?:один|1)\s+(?:участник\s+)?из\s+(?:тр[её]х|3)/iu);
  assert.ok(game.state.log.every(line => !line.message.includes('{позывной}')));
});

test('Паук узнаёт позывной Объекта 001 из заключения Хомы, затем Система открывает личное сообщение', () => {
  const game = play();
  game.act('signIn', 'Маяк');
  game.act('jump', 'unpack');
  for (const _ of story.final) game.act('dialog');
  assert.equal(game.state.screen, 'unpack');
  game.act('open-attachment');
  assert.equal(game.state.screen, 'birthday');
  const common = game.state.log.filter(line => line.channel === 'Общий канал');
  const spider = line => line.agent.startsWith('Паук');
  assert.match(common[0].message, /запрос.*согласован/iu);
  const aim = common.findIndex(line => spider(line) && /остановить войны/iu.test(line.message));
  const choice = common.findIndex(line => spider(line) && /001/.test(line.message) && /восемь минут/.test(line.message));
  const report = common.findIndex(line => line.agent === 'Хома' && /Объект 001/iu.test(line.message));
  const surprise = common.findIndex(line => spider(line) && /свет выключила/iu.test(line.message));
  assert.ok(aim >= 0 && choice > aim, 'Паук объясняет цель операции и выбор кандидата');
  assert.ok(report > choice && surprise > report, 'Паук узнаёт игрока после передачи заключения');
  assert.ok(!common.slice(0, report).some(line => spider(line) && line.message.includes('Маяк')));
  assert.match(common[report].message, /Объект 001.*агент Маяк.*расшифровал.*своё решение/iu);
  assert.ok(common.slice(0, report).some(line => spider(line) && /передать ему приглашение.*в отпуске/iu.test(line.message)));
  const last = game.state.log.at(-1);
  assert.equal(last.channel, 'Инкогнито');
  assert.equal(last.agent, 'Система');
  assert.match(last.message, /Маяк.*30 декабря.*агент Хома/iu);
});

test('игрок узнаёт себя до отправки своего досье, Хома подтверждает догадку в закрытом канале', () => {
  const game = play();
  game.act('signIn', 'Полярник');
  game.act('jump', 'identity');
  const identity = game.state;
  assert.equal(identity.screen, 'identity');
  assert.equal(identity.files, 10);
  const incomplete = { ...identity, files: 9 };
  assert.deepEqual(advance(incomplete, { action: 'recognize' }, story), incomplete);
  game.act('submit-dossier');
  assert.deepEqual(game.state, identity);
  game.act('recognize');
  const candidate = game.state;
  assert.equal(candidate.screen, 'candidate');
  const recognition = candidate.log.slice(identity.log.length);
  assert.equal(recognition[0].player, true);
  assert.equal(recognition[0].agent, 'Полярник');
  assert.match(recognition[0].message, /Подтверждаю. Это я/iu);
  assert.ok(recognition.every(line => line.channel === 'Инкогнито'));
  const homa = recognition.filter(line => line.agent === 'Хома').map(line => line.message).join(' ');
  assert.match(homa, /с чем помочь в первую очередь/iu);
  assert.match(homa, /Полярник/);
  game.act('recognize');
  assert.deepEqual(game.state, candidate);
  const partial = { ...candidate, files: 9 };
  assert.deepEqual(advance(partial, { action: 'submit-dossier' }, story), partial);
  game.act('submit-dossier');
  assert.equal(game.state.screen, 'game');
  assert.equal(game.state.step, 10);
  const submitted = game.state.log.slice(candidate.log.length);
  assert.equal(submitted[0].player, true);
  assert.match(submitted[0].message, /сво[её] досье/iu);
  assert.ok(submitted.some(line => line.agent === 'Система' && /досье принято/iu.test(line.message)));
  assert.ok(submitted.every(line => line.channel === 'Инкогнито'));
  const plan = game.state;
  game.act('submit-dossier');
  assert.deepEqual(game.state, plan);
});

test('протокол запускается один раз, лишний сигнал смены реплики не перезапускает поздравление', () => {
  const game = play();
  game.act('jump', 'step10');
  const before = game.state;
  game.act('activate');
  assert.deepEqual(game.state, before);
  solveSchedule(game);
  const result = game.state;
  game.act('dialog');
  assert.deepEqual(game.state, result);
  game.act('activate');
  game.act('dialog');
  const speaking = game.state;
  game.act('open-attachment');
  assert.deepEqual(game.state, speaking);
  assert.equal(speaking.finalLine, 1);
  game.act('activate');
  assert.deepEqual(game.state, speaking);
  for (let i = 1; i < story.final.length; i++) game.act('dialog');
  game.act('dialog');
  assert.equal(game.state.screen, 'unpack');
  game.act('open-attachment');
  const birthday = game.state;
  assert.equal(birthday.screen, 'birthday');
  game.act('dialog');
  game.act('activate');
  assert.deepEqual(game.state, birthday);
});

test('отладочный переход загружает нужные файлы и фазу, сохраняя исходное состояние', () => {
  const first = initialState();
  const opened = advance(first, { action: 'debug' }, story);
  const jumped = advance(opened, { action: 'jump', value: 'calendar' }, story);
  assert.equal(first.debug, false);
  assert.equal(opened.debug, true);
  assert.equal(jumped.debug, false);
  assert.equal(jumped.step, 7);
  assert.equal(jumped.phase, 1);
  assert.equal(jumped.files, 7);
  assert.deepEqual(jumped.order, ['d30', 'd31']);
  assert.equal(jumped.values.minute, 4);
  assert.ok(!jumped.values.local);
  assert.equal(jumped.agent, 'Север');
  assert.ok(jumped.log.some(line => line.message === withCallSign(opening[0][1], jumped.agent)));
  assert.deepEqual(jumped.log.slice(jumped.arrivedThrough - arrivalLines.length, jumped.arrivedThrough).map(line => line.message),
    arrivalLines.map(([, , , message]) => withCallSign(message, jumped.agent)));
  const final = advance(jumped, { action: 'jump', value: 'unpack' }, story);
  assert.equal(final.files, 10);
  assert.deepEqual(final.log.slice(0, -1), jumped.log);
  assert.equal(final.log.at(-1).channel, 'Общий канал');
  assert.equal(final.finalLine, 0);
});

for (const checkpoint of ['identity', 'candidate', 'step10']) {
  test(`отладка через ${checkpoint} открывает чистое расписание после другой задачи и при повторе`, () => {
    const game = play();
    game.act('start');
    game.act('signIn', 'Маяк');
    game.act('jump', 'calendar');
    game.act('local-control');
    game.act('seek-tape', 1);
    assert.equal(game.state.values.minute, 1);

    for (const from of ['calendar', 'result']) {
      game.act('jump', checkpoint);
      if (checkpoint === 'identity') {
        assert.equal(game.state.screen, 'identity');
        game.act('recognize');
      }
      if (checkpoint !== 'step10') {
        assert.equal(game.state.screen, 'candidate');
        game.act('submit-dossier');
      }

      assert.equal(game.state.screen, 'game', from);
      assert.equal(game.state.step, 10, from);
      assert.equal(game.state.agent, 'Маяк');
      assert.equal(game.state.files, 10);
      assert.equal(game.state.phase, 0);
      assert.deepEqual(game.state.values, {}, from);
      assert.ok(!game.state.log.some(line => /100\s*(?:%|процент)/iu.test(line.message)));
      game.act('check');
      assert.equal(game.state.screen, 'game', from);
      solveSchedule(game);
      assert.equal(game.state.screen, 'result', from);
    }
  });
}
