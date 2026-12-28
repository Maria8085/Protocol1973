import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import * as briefing from '../src/briefing.js';
import { briefingCues, playBriefingVoice } from '../src/briefingAudio.js';

const { system, questions } = briefingCues(briefing);

test('записи охватывают все реплики брифинга, в том числе вопросы игрока', () => {
  const folder = new URL('../art/audio/briefing/', import.meta.url);
  const ids = [];
  for (const first of [system, ...questions.values()]) {
    for (let cue = first; cue && cue !== 'arrival'; cue = cue.next) ids.push(cue.id + '.mp3');
  }
  assert.deepEqual(readdirSync(folder).filter(file => file.endsWith('.mp3')).sort(), ids.sort());
  for (const file of ids) assert.ok(statSync(new URL(file, folder)).size > 1024, file);
});

test('реплики брифинга следуют сценарию, каждая ветка ведёт только к своему ответу', () => {
  assert.deepEqual(system.line, ['Система', briefing.recordingStart]);
  let cue = system.next;
  for (const [index, line] of briefing.opening.entries()) {
    assert.equal(cue.id, 'opening-' + String(index + 1).padStart(2, '0'));
    assert.equal(cue.line, line);
    assert.equal(cue.stage, index);
    cue = cue.next;
  }
  assert.equal(cue, null);
  for (const [id, , answer, speaker = 'Хома'] of briefing.choices) {
    const question = questions.get(id);
    assert.equal(question.id, 'question-' + id);
    assert.equal(question.choice, id);
    if (id === 'access') continue;
    assert.equal(question.next.id, 'answer-' + id);
    assert.deepEqual(question.next.line, [speaker, answer]);
    assert.equal(question.next.next, null);
  }
  cue = questions.get('access').next;
  for (const [index, line] of briefing.assignment.entries()) {
    assert.equal(cue.id, 'assignment-' + String(index + 1).padStart(2, '0'));
    assert.equal(cue.line, line);
    assert.equal(cue.showPlan, true);
    cue = cue.next;
  }
  assert.equal(cue, 'arrival');
});

function fakeAudio(t) {
  const players = [];
  const previous = globalThis.Audio;
  t.after(() => {
    if (previous === undefined) delete globalThis.Audio;
    else globalThis.Audio = previous;
  });
  globalThis.Audio = class {
    constructor(url) { this.src = url; players.push(this); }
    play() {
      if (this.src === 'blocked') return Promise.reject(new Error('blocked'));
      this.onplaying?.();
      return Promise.resolve();
    }
    pause() { this.paused = true; }
    removeAttribute(key) { delete this[key]; }
    load() {}
  };
  return players;
}

test('отмена до запуска и опоздавший ended не запускают следующую реплику', async t => {
  const players = fakeAudio(t);
  let advances = 0;
  const next = () => advances++;
  playBriefingVoice('system', next)();
  const stop = playBriefingVoice('question-intel', next);
  await Promise.resolve();
  assert.equal(players.length, 1);
  const ended = players[0].onended;
  stop();
  assert.equal(players[0].paused, true);
  assert.equal(players[0].src, undefined);
  ended();
  assert.equal(advances, 0);
});

test('окончание, ошибка и запрет воспроизведения завершают вопрос ровно один раз', async t => {
  const players = fakeAudio(t);
  let advances = 0;
  const next = () => advances++;
  for (const event of ['onended', 'onerror']) {
    playBriefingVoice('question-name', next);
    await Promise.resolve();
    const done = players.at(-1)[event];
    done();
    done();
  }
  assert.equal(advances, 2);
  playBriefingVoice('blocked', next);
  playBriefingVoice(undefined, next);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(advances, 4);
});
