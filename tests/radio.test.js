import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { advance, initialState } from '../src/engine.js';
import { signalEdges, signalError } from '../src/signal.js';
import { taskDialogue } from '../src/scenario.js';
import { firstRun, restoredRun, diagnoseRun } from '../src/equipment.js';

const act = (state, action, value) => advance(state, { action, value });

test('озвучка сигнала покрывает обе подсказки на каждом пути, ошибки и передачу досье', () => {
  const start = act(act(initialState(), 'signIn', 'Луна'), 'game');
  const heard = new Set();
  function record(entries) {
    for (const { radioId, message } of entries) {
      assert.ok(radioId, message);
      heard.add(radioId);
    }
    return entries.map(entry => entry.radioId);
  }
  assert.deepEqual(record(start.log.slice(start.arrivedThrough)), ['01', '02', '03']);
  assert.match(start.log.at(-1).message, /Агент Луна,/);
  function visit(state) {
    const here = state.order.at(-1) ?? 'start';
    const hint = act(state, 'signal-hint');
    const again = act(hint, 'signal-hint');
    record(again.log.slice(state.log.length));
    if (here === 'end') {
      const result = act(state, 'check');
      const lines = result.log.slice(state.log.length);
      if (signalError(state.order)) {
        assert.equal(lines.length, 1);
        record(lines);
      } else {
        assert.deepEqual(record(lines.slice(0, -taskDialogue[1].length)), ['49', '50', '51', '52']);
        assert.deepEqual(lines.slice(-taskDialogue[1].length).map(line => line.radioId), ['algorithm-01', 'algorithm-02']);
      }
      return;
    }
    for (const edge of signalEdges) {
      if (!edge.includes(here)) continue;
      const next = edge.find(node => node !== here);
      if (next === 'start' || state.order.includes(next)) continue;
      const moved = act(state, 'node', next);
      record(moved.log.slice(state.log.length));
      visit(moved);
    }
  }
  visit(start);
  assert.equal(heard.size, 52);
  for (const id of heard) {
    assert.ok(statSync(new URL('../art/audio/radio/' + id + '.mp3', import.meta.url)).size > 0);
  }
});

test('раннее решение сохраняется до конца переговоров и выдачи досье', () => {
  let state = act(act(initialState(), 'signIn', 'Луна'), 'game');
  const heardThrough = state.arrivedThrough;
  const queued = state.log.length;
  const early = (action, value) => { state = advance(state, { action, value, heardThrough }); };
  early('signal-hint');
  early('check');
  assert.equal(state.log.length, queued);
  assert.ok(state.notice);
  for (const node of ['A','B','C','J','K','L','F','end']) early('node', node);
  early('check');
  early('reset');
  early('finish-dialogue');
  assert.equal(state.step, 0);
  assert.equal(state.order.at(-1), 'end');
  const finish = () => { state = advance(state, { action: 'finish-dialogue', heardThrough: state.log.length }); };
  finish();
  assert.equal(state.step, 0);
  assert.ok(state.log.length > queued);
  finish();
  assert.equal(state.step, 1);
  assert.ok(!state.pendingAdvance);
});

test('алгоритм озвучен при любом порядке команд до и после вызова Паука', () => {
  const state = act(act(initialState(), 'signIn', 'Луна'), 'jump', 'step1');
  const heard = new Set();
  function record(entries) {
    return entries.map(({ radioId, message }) => {
      assert.match(radioId ?? '', /^algorithm-\d\d$/, message);
      heard.add(radioId);
      return radioId;
    });
  }
  assert.deepEqual(record(state.log.slice(-2)), ['algorithm-01', 'algorithm-02']);
  assert.match(state.log.at(-1).message, /Агент Луна,/);
  function visit(base, keys, order = []) {
    const current = { ...base, order };
    if (!base.phase || order.length === keys.length) {
      const twice = act(act(current, 'station-hint'), 'station-hint');
      assert.equal(twice.log.length, current.log.length + 2);
      record(twice.log.slice(current.log.length));
    }
    if (order.length === keys.length) {
      const result = act(current, 'check');
      const added = result.log.slice(current.log.length);
      const error = diagnoseRun(order, base.phase);
      if (error) {
        assert.equal(added.length, 1);
        assert.equal(added[0].message, error.error);
        record(added);
      } else if (!base.phase) {
        assert.deepEqual(record(added), ['algorithm-03', 'algorithm-04', 'algorithm-05']);
        visit(result, restoredRun);
      } else {
        assert.deepEqual(record(added.slice(0, 2)), ['algorithm-06', 'algorithm-07']);
      }
      return;
    }
    for (const key of keys) if (!order.includes(key)) visit(base, keys, [...order, key]);
  }
  visit(state, firstRun);
  assert.equal(heard.size, 26);
  for (const id of heard) {
    assert.ok(statSync(new URL('../art/audio/radio/' + id + '.mp3', import.meta.url)).size > 0);
  }
  assert.ok(heard.has('algorithm-26'));
});

test('раннее подключение ждёт конца разговора, переход на резерв ждёт Дайла', () => {
  let state = act(initialState(), 'jump', 'step1');
  const submit = order => {
    const length = state.log.length;
    state = advance({ ...state, order }, { action: 'check', heardThrough: length - 1 });
    assert.equal(state.log.length, length);
    assert.equal(advance(state, { action: 'finish-dialogue', heardThrough: length - 1 }), state);
    state = advance(state, { action: 'finish-dialogue', heardThrough: length });
    assert.ok(!state.pendingAdvance);
  };
  submit(firstRun);
  assert.equal(state.log[state.callAt].radioId, 'algorithm-04');
  assert.equal(state.log.at(-1).radioId, 'algorithm-05');
  submit(['session','fetch','verify','unpack','display']);
  assert.equal(state.step, 2);
  assert.deepEqual(state.log.slice(-taskDialogue[2].length - 2).slice(0, 2).map(row => row.radioId),
    ['algorithm-06', 'algorithm-07']);
});

test('озвучка резервного питания покрывает диалог, подсказки и ответы щита', () => {
  const start = act(initialState(), 'jump', 'step2');
  const ids = new Set();
  function record(lines) {
    for (const {radioId, message} of lines) {
      assert.ok(radioId, message);
      ids.add(radioId);
    }
  }
  record(start.log.slice(start.arrivedThrough));
  assert.deepEqual(start.log.slice(start.arrivedThrough).map(line => line.radioId),
    ['algorithm-06','algorithm-07','power-03']);
  for (const archive of ['', 'A', 'B']) {
    for (const cool of ['', 'A', 'B']) {
      for (const link of ['', 'A', 'B']) {
        const state = {...start, values:{archive, cool, link}};
        const hinted = act(act(state,'station-hint'),'station-hint');
        record(hinted.log.slice(start.log.length));
        const result = act(state,'check');
        const added = result.log.slice(start.log.length);
        record(result.step === 3 ? added.slice(0,-taskDialogue[3].length) : added);
      }
    }
  }
  assert.equal(ids.size,21);
  for (const id of ids) assert.ok(statSync(new URL('../art/audio/radio/'+id+'.mp3',import.meta.url)).size > 0);
});

test('озвучка щитка охватывает разговор, подсказки для всех проводов и неверную схему', () => {
  const start = act(initialState(), 'jump', 'step3');
  const camera = act(start, 'connect-camera');
  const panel = act(camera, 'remove-loom');
  const clips = new Set();
  function record(entries) {
    for (const entry of entries) {
      assert.ok(entry.radioId, entry.message);
      clips.add(entry.radioId);
    }
  }
  record(panel.log.slice(start.arrivedThrough));
  for (const state of [start,camera]) record(act(state,'station-hint').log.slice(-1));
  const shapes = ['circle','triangle','square'];
  function visit(state, index) {
    if (index < shapes.length) {
      visit(state,index+1);
      for (const shape of shapes) {
        if (Object.values(state.values).includes(shape)) continue;
        visit(advance(state,{action:'field',field:'line'+(index+1),value:shape}),index+1);
      }
      return;
    }
    for (const selected of ['', 'line1','line2','line3']) record(act(state,'station-hint',selected).log.slice(-1));
    if (Object.keys(state.values).length !== 3) return;
    const result = act(state,'check');
    const added = result.log.slice(state.log.length);
    record(result.step === 4 ? added.slice(0,-taskDialogue[4].length) : added);
    if (result.step === 4) {
      let waiting = advance(state,{action:'check',heardThrough:state.log.length-1});
      assert.equal(waiting.step,3);
      waiting = advance(waiting,{action:'finish-dialogue',heardThrough:waiting.log.length});
      assert.equal(waiting.step,3);
      assert.equal(waiting.log.at(-1).radioId,'wiring-13');
      assert.equal(advance(waiting,{action:'finish-dialogue',heardThrough:waiting.log.length}).step,4);
    }
  }
  visit(panel,0);
  assert.equal(clips.size,23);
  for (const id of clips) assert.ok(statSync(new URL('../art/audio/radio/'+id+'.mp3',import.meta.url)).size > 0);
});

test('на складе озвучены все лоты, подсказки, ошибки и отмена заказа', () => {
  const ids = new Set();
  function record(entries) {
    for (const {radioId, message} of entries) {
      assert.match(radioId || '', /^supply-\d\d$/, message);
      ids.add(radioId);
    }
  }
  function hints(state) {
    const first = act(state,'station-hint');
    record(act(first,'station-hint').log.slice(state.log.length));
  }
  const start = act(initialState(),'jump','step4');
  const opened = act(start,'open-safe');
  const catalog = act(opened,'catalog');
  record(catalog.log.slice(start.arrivedThrough));
  record(act(start,'dossier-reminder').log.slice(start.log.length));
  for (const state of [start, opened, catalog]) hints(state);
  for (const lot of ['a','b','c']) {
    const picked = act(catalog,'pick',lot);
    hints(picked);
    const priced = act(picked,'invoice');
    record(priced.log.slice(picked.log.length));
    hints(priced);
    const result = act(priced,'check');
    const entries = result.log.slice(priced.log.length);
    record(result.step === 5 ? entries.slice(0,-taskDialogue[5].length) : entries);
    if (lot === 'c') {
      const queued = advance(priced,{action:'check',heardThrough:priced.log.length-1});
      assert.equal(queued.step,4);
      assert.equal(queued.log.length,priced.log.length);
      const done = advance(queued,{action:'finish-dialogue',heardThrough:queued.log.length});
      assert.equal(done.step,5);
      assert.equal(done.log[done.cancelAt-1].radioId,'supply-09');
    }
  }
  assert.equal(ids.size,24);
  for (const id of ids) assert.ok(statSync(new URL('../art/audio/radio/'+id+'.mp3',import.meta.url)).size > 0);
});

test('озвучка ящика покрывает осмотр трёх приводов и ждёт окончания реплики перед установкой', () => {
  const start = act(initialState(), 'jump', 'step5');
  const box = act(start, 'toolbox');
  const ids = new Set();
  function record(entries) {
    for (const {radioId, message} of entries) {
      assert.match(radioId || '', /^drives-\d\d$/, message);
      ids.add(radioId);
    }
  }
  function hints(state, view) {
    record(act(act(state,'station-hint',view),'station-hint',view).log.slice(state.log.length));
  }
  record(start.log.slice(-1));
  hints(start,'pending');
  hints(start,'cancelled');
  hints(box);
  record(act(box,'check').log.slice(box.log.length));
  for (const part of ['left','middle','right']) {
    const picked = act(box,'pick',part);
    record(act(picked,'remind-flip').log.slice(picked.log.length));
    record(act(picked,'check').log.slice(picked.log.length));
    hints(picked);
    const flipped = act(picked,'flip');
    record(flipped.log.slice(picked.log.length));
    hints(flipped);
    assert.equal(act(flipped,'flip').log.length,flipped.log.length);
    const result = act(flipped,'check');
    record(result.log.slice(flipped.log.length));
    if (part === 'right') {
      const queued = advance(flipped,{action:'check',heardThrough:flipped.log.length-1});
      assert.equal(queued.step,5);
      assert.equal(queued.log.length,flipped.log.length);
      const done = advance(queued,{action:'finish-dialogue',heardThrough:queued.log.length});
      assert.equal(done.step,6);
      assert.deepEqual(done.log.slice(queued.log.length).map(entry => entry.radioId),
        ['drives-04','drives-05','drives-06','drives-07','drives-08','drives-09','drives-10']);
    } else assert.equal(result.step,5);
  }
  assert.equal(ids.size,20);
  for (const id of ids) assert.ok(statSync(new URL('../art/audio/radio/'+id+'.mp3',import.meta.url)).size > 0);
});

test('журналы озвучены на полке, внутри всех томов и при раннем подтверждении времени', () => {
  const ids = new Set();
  function record(lines) {
    for (const {radioId, message} of lines) {
      assert.match(radioId || '', /^books-\d\d$/, message);
      ids.add(radioId);
    }
  }
  function hints(state, view) {
    record(act(act(state,'station-hint',view),'station-hint',view).log.slice(state.log.length));
  }
  const start = act(initialState(),'jump','step6');
  hints(start);
  const shelf = act(start,'books');
  record(shelf.log.slice(start.log.length));
  hints(shelf,'shelf');
  const first = act(shelf,'book','a');
  hints(first,'a');
  const lifted = act(first,'lift-label');
  record(lifted.log.slice(first.log.length));
  hints(lifted,'a');
  const second = act(lifted,'book','b');
  hints(second,'b');
  hints(second,'shelf');
  const third = act(shelf,'book','c');
  hints(third,'c');
  const queued = advance(third,{action:'check',heardThrough:third.log.length-1});
  assert.equal(queued.step,6);
  assert.equal(queued.log.length,third.log.length);
  assert.equal(advance(queued,{action:'finish-dialogue',heardThrough:queued.log.length-1}),queued);
  const done = advance(queued,{action:'finish-dialogue',heardThrough:queued.log.length});
  assert.equal(done.step,7);
  const transition = done.log.slice(queued.log.length,-taskDialogue[7].length);
  assert.deepEqual(transition.map(e=>e.radioId),['books-05','books-06','books-07']);
  record(transition);
  record(act(done,'dossier-reminder').log.slice(done.log.length));
  assert.equal(ids.size,15);
  for (const id of ids) assert.ok(statSync(new URL('../art/audio/radio/'+id+'.mp3',import.meta.url)).size > 0);
});
