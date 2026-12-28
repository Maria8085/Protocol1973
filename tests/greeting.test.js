import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { waveform, formatTime } from '../src/greeting.js';
import { advance, initialState } from '../src/engine.js';

const story = JSON.parse(readFileSync(new URL('../src/story-data.json', import.meta.url), 'utf8'));
const act = (state, action, value) => advance(state, { action, value }, story);

test('расшифровка сохраняет приветствие и подпись Маши', () => {
  assert.equal(story.greeting[0], 'Папа, с днём рождения!');
  assert.equal(story.greeting.at(-1), 'Твоя Маша');
  assert.ok(story.greeting[1].startsWith('Ты сделал программу'));
});

test('форма звуковой волны следует амплитуде записи, включая паузы', () => {
  const samples = new Float32Array(168);
  samples[2] = .5;
  samples[3] = -.5;
  samples[4] = -1;
  samples[5] = 1;
  const bars = waveform(samples).split('M').slice(1);
  assert.equal(bars.length, 84);
  assert.deepEqual(bars.slice(0,3).map(bar => parseFloat(bar.split('v')[1])), [2,14,26]);
  assert.doesNotMatch(waveform(new Float32Array(0)), /Infinity|NaN/);
});

test('время аудио записывается в минутах и секундах', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(59.95), '00:59');
  assert.equal(formatTime(61), '01:01');
});

test('после распаковки доступны все файлы, отметки о чтении не сбрасываются', () => {
  let state = act(initialState(), 'jump', 'unpack');
  state = act(state, 'read-file', 2);
  for (const _ of story.final) state = act(state, 'dialog');
  state = act(state, 'open-attachment');
  assert.equal(state.screen, 'birthday');
  assert.deepEqual([...state.readFiles], [2]);
  assert.equal(state.files, 10);
  const log = state.log;
  for (let i=0; i<10; i++) state = act(state, 'read-file', i);
  assert.equal(state.readFiles.size, 10);
  assert.deepEqual(state.log, log);
  assert.equal(state.screen, 'birthday');
});
