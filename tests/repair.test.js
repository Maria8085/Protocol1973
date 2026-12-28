import test from 'node:test';
import assert from 'node:assert/strict';
import { duration, repairFrame, secondReelTime, evidenceTime, timecode } from '../src/repair.js';

test('таймер камеры переходит на вторую кассету точно в полночь', () => {
  assert.deepEqual(timecode(0), { day:'30.12.25', clock:'23:58:00' });
  assert.deepEqual(timecode(3.99), { day:'30.12.25', clock:'23:59:59' });
  assert.deepEqual(timecode(4), { day:'31.12.25', clock:'00:00:00' });
  assert.deepEqual(timecode(duration), { day:'31.12.25', clock:'00:06:00' });
});

test('кадры на границах пропуска совпадают с временем и состоянием стенда на записи', () => {
  const before = secondReelTime(0), after = secondReelTime(4);
  assert.equal(timecode(before).clock, '00:00:00');
  assert.equal(timecode(after).clock, '00:04:00');
  assert.equal(repairFrame(before).running, false);
  assert.equal(repairFrame(after).running, true);
  assert.equal(repairFrame(after).passed, false);
  assert.ok(before < evidenceTime && evidenceTime < after);
});

test('камера показывает демонтаж, установку и запуск именно в пропущенном фрагменте', () => {
  const empty = repairFrame(5);
  assert.equal(empty.removal, 1);
  assert.equal(empty.insertion, 0);
  assert.equal(empty.running, false);
  const fitting = repairFrame(9);
  assert.equal(fitting.rightReach, 1);
  assert.ok(fitting.insertion > 0 && fitting.insertion < 1);
  assert.match(fitting.caption, /001/);
  const ready = repairFrame(10.25);
  assert.equal(ready.insertion, 1);
  assert.equal(ready.newLift, 0);
  assert.equal(ready.running, false);
  const start = repairFrame(11.25);
  assert.equal(start.pressure, 1);
  assert.equal(start.running, true);
  assert.match(timecode(11.25).clock, /^00:03/);
  assert.ok(repairFrame(12).angle > start.angle);
  assert.equal(repairFrame(12).passed, false);
  assert.equal(repairFrame(duration).passed, true);
  assert.deepEqual(repairFrame(5), empty);
});
