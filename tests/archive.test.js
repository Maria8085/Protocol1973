import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, initialState } from '../src/engine.js';
import { journal, report } from '../src/archive.js';
import { agenda } from '../src/scenario.js';
import { planStart } from '../src/plan.js';

const act = (state,action,value,field) => advance(state,{action,value,field});
const jump = name => act({...initialState(), agent:'Север'},'jump',name);
const place = (state, ids) => ids.reduce((s,id,i)=>act(s,'place-reel',i,id),state);

function expectFootage(state) {
  assert.equal(state.screen, 'game');
  assert.equal(state.step, 7);
  assert.equal(state.phase, 2);
  assert.equal(state.files, 7);
  assert.deepEqual(state.order, ['d30', 'd31']);
  assert.equal(state.values.local, true);
  assert.equal(state.values.minute, 0);
}

test('подмена в первом томе обнаруживается при осмотре и не появляется снова', () => {
  const first = act(act(jump('step6'),'books'),'book','a');
  const log = first.log.slice(first.arrivedThrough);
  const dail = log.filter(line => line.agent === 'Дайл').map(line => line.message).join(' ');
  assert.match(dail, /УРВВ.*выбран Объект 001/iu);
  assert.match(dail, /испытывали стенд.*дежурного техника.*рукаве.*номер 001/iu);
  assert.ok(log.some(line => line.player && /Агент Дайл.*что там в отчёте/iu.test(line.message)));
  assert.ok(log.some(line => line.agent === 'Хома' && /из наших попыток.*испытание по досье/iu.test(line.message)));
  assert.ok(log.every(l=>!l.message.includes('041')));
  assert.equal(first.values.lifted,undefined);
  const uncovered = act(first,'lift-label');
  assert.equal(uncovered.values.lifted,'yes');
  assert.equal(act(uncovered,'lift-label').log.length,uncovered.log.length);
  const again = act(act(uncovered,'book','b'),'book','a');
  assert.equal(again.values.lifted,'yes');
  assert.match(act(again,'check').notice,/041/);
  assert.equal(act(act(again,'book','c'),'check').step,7);
});

test('«Через полночь» принимает только две нужные кассеты и меняет их местами без копирования', () => {
  const start = jump('step7');
  assert.deepEqual(start.order, [null, null]);
  const first = place(start, ['d30']);
  for (const id of ['d29', 'd01', 'unknown']) {
    for (const slot of [0, 1]) {
      assert.deepEqual(act(first, 'place-reel', slot, id).order, first.order);
    }
  }
  for (const slot of [-1, 2, 0.5, '1']) {
    assert.deepEqual(act(first, 'place-reel', slot, 'd31').order, first.order);
  }
  const moved = act(first, 'place-reel', 1, 'd30');
  assert.deepEqual(moved.order, [null, 'd30']);
  const reversed = act(moved, 'place-reel', 0, 'd31');
  assert.deepEqual(reversed.order, ['d31', 'd30']);
  for (const incomplete of [start, first, moved, reversed]) {
    const retry = act(incomplete, 'check');
    assert.equal(retry.step, 7);
    assert.equal(retry.phase, 0);
    assert.equal(retry.files, 7);
    assert.ok(retry.notice);
  }
  const right = act(reversed, 'place-reel', 0, 'd30');
  assert.deepEqual(right.order, ['d30', 'd31']);
  assert.equal(act(right, 'check').phase, 1);
});

test('Паук сдвигает только время второй кассеты, перемотка доступна после местного управления', () => {
  const ready = place(jump('step7'), ['d30', 'd31']);
  const early = act(act(ready, 'local-control'), 'seek-tape', 3);
  assert.deepEqual(early.values, ready.values);
  const jammed = act(ready, 'check');
  for (const state of [jammed, jump('calendar')]) {
    assert.equal(state.step, 7);
    assert.equal(state.phase, 1);
    assert.equal(state.files, 7);
    assert.deepEqual(state.order, ['d30', 'd31']);
    assert.equal(state.values.minute, 4);
    assert.ok(!state.values.local);
    const locked = act(state, 'seek-tape', 0);
    assert.equal(locked.values.minute, 4);
    assert.equal(act(locked, 'check').phase, 1);
    const remote = { ...state, values: { ...state.values, minute: 0 } };
    assert.equal(act(remote, 'check').phase, 1);
    const local = act(state, 'local-control');
    assert.equal(local.values.local, true);
    assert.equal(local.values.minute, 4);
    for (const loaded of [state, local]) {
      assert.deepEqual(act(loaded, 'place-reel', 0, 'd31').order, state.order);
    }
    for (const invalid of [-1, 7, 0.5, '0', null]) {
      assert.equal(act(local, 'seek-tape', invalid).values.minute, 4);
    }
    for (let minute = 0; minute <= 6; minute++) {
      const positioned = act(local, 'seek-tape', minute);
      assert.equal(positioned.values.minute, minute);
      assert.deepEqual(positioned.order, ['d30', 'd31']);
      const result = act(positioned, 'check');
      if (minute === 0) expectFootage(result);
      else {
        assert.equal(result.step, 7);
        assert.equal(result.phase, 1);
        assert.equal(result.files, 7);
        assert.ok(result.notice);
      }
    }
  }
});

test('до просмотра плёнки отчёт нельзя открыть даже после перемотки на полночь', () => {
  const start = jump('step7');
  const loaded = place(start, ['d30', 'd31']);
  const jammed = act(loaded, 'check');
  const local = act(jammed, 'local-control');
  const rewound = act(local, 'seek-tape', 0);
  for (const before of [start, loaded, jammed, local, rewound]) {
    assert.deepEqual(act(before, 'open-report'), before);
  }
  const footage = act(rewound, 'check');
  expectFootage(footage);
  for (const outside of [{ ...footage, screen: 'result' }, { ...footage, step: 9 }]) {
    assert.deepEqual(act(outside, 'open-report'), outside);
  }
});

test('при просмотре плёнка зафиксирована, восьмой файл появляется только с отчётом', () => {
  const rewound = act(act(jump('calendar'), 'local-control'), 'seek-tape', 0);
  for (const footage of [act(rewound, 'check'), jump('footage')]) {
    expectFootage(footage);
    for (const event of [['check'], ['seek-tape', 6], ['local-control'], ['place-reel', 0, 'd31']]) {
      assert.deepEqual(act(footage, ...event), footage);
    }
    const reportView = act(footage, 'open-report');
    assert.equal(reportView.screen, 'game');
    assert.equal(reportView.step, 8);
    assert.equal(reportView.phase, 0);
    assert.equal(reportView.files, 8);
    assert.deepEqual(act(reportView, 'open-report'), reportView);
  }
});

test('отладка открывает просмотр с полуночи и позволяет вернуться к любой стадии проигрывателя', () => {
  const local = act(jump('calendar'), 'local-control');
  const offset = act(local, 'seek-tape', 6);
  const footage = act(act(offset, 'debug'), 'jump', 'footage');
  expectFootage(footage);
  assert.equal(footage.debug, false);
  assert.equal(footage.agent, offset.agent);
  expectFootage(act(footage, 'jump', 'footage'));
  for (const checkpoint of ['step7', 'calendar']) {
    const reset = act(footage, 'jump', checkpoint);
    const clean = jump(checkpoint);
    assert.equal(reset.phase, clean.phase);
    assert.deepEqual(reset.order, clean.order);
    assert.deepEqual(reset.values, clean.values);
    assert.equal(act(reset, 'check').phase, clean.phase);
    assert.deepEqual(act(reset, 'open-report'), reset);
  }
});

test('одного клика недостаточно, только одна из девяти пар исправляет отчёт', () => {
  const start = jump('step8');
  assert.equal(act(start,'call-reader').step,8);
  let correct = 0;
  for (const claim of report) {
    const chosen = act(start,'evidence',claim.id,'claim');
    assert.equal(act(chosen,'check').phase,0);
    for (const proof of journal) {
      const pair = act(chosen,'evidence',proof.id,'proof');
      const verdict = act(pair,'check');
      if (claim.id === 'quit' && proof.id === 'resume') {
        correct++;
        assert.equal(verdict.files,9);
        assert.equal(verdict.phase,1);
        assert.equal(act(verdict,'check').log.length,verdict.log.length);
        const reader = act(verdict,'call-reader');
        assert.equal(reader.step,9);
        assert.equal(reader.files,10);
      } else {
        assert.equal(verdict.files,8);
        assert.equal(verdict.phase,0);
        assert.ok(verdict.notice);
      }
    }
  }
  assert.equal(correct,1);
});

test('десятый файл приходит из архива до настройки считывателя, отмена передачи его сохраняет', () => {
  const claim = act(jump('step8'), 'evidence', 'quit', 'claim');
  const corrected = act(act(claim, 'evidence', 'resume', 'proof'), 'check');
  assert.equal(corrected.files, 9);
  const connected = act(corrected, 'call-reader');
  const updates = connected.log.slice(corrected.log.length).map(line => line.message).join(' ');
  assert.match(updates, /архив|склад/iu);
  for (const reader of [connected, jump('step9')]) {
    assert.equal(reader.screen, 'game');
    assert.equal(reader.step, 9);
    assert.equal(reader.phase, 0);
    assert.equal(reader.files, 10);
    assert.equal(act(reader, 'check').screen, 'game');
    const cancelled = act(act(reader, 'transfer-socket', '2'), 'transfer-cancel');
    assert.equal(cancelled.files, 10);
    assert.equal(cancelled.step, 9);
  }
});

test('план смены решается обменом карточек, отмена и отладка сбрасывают ход', () => {
  let state = jump('step10');
  const swapped = act(state,'swap-plan',[0,1],'Папа');
  const back = act(swapped,'swap-plan',[0,1],'Папа');
  assert.equal(back.values['Папа 9:00'],planStart[0][0]);
  assert.deepEqual(act(swapped,'jump','step10').values,{});
  assert.equal(act(state,'check').screen,'game');
  for(const [lane,agent] of agenda.entries()){
    const current=[...planStart[lane]];
    for(let i=0;i<4;i++){
      const index=current.indexOf(String(i));
      if(index===i)continue;
      state=act(state,'swap-plan',[i,index],agent.agent);
      [current[i],current[index]]=[current[index],current[i]];
    }
  }
  assert.equal(act(state,'check').screen,'result');
});
