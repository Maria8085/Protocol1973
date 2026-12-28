import test from 'node:test';
import assert from 'node:assert/strict';
import { agenda } from '../src/scenario.js';
import { planStart, planTimes, planColumns, planError, planHint, firstConflict } from '../src/plan.js';

test('подсказки агента Дайл по очереди исправляют план от первого хода до запуска', () => {
  const state = { values: {} };
  assert.deepEqual(planColumns(state), planStart);
  const initial = planStart.map(column => [...column]);
  for (let move = 0; move < 12; move++) {
    const columns = planColumns(state);
    const conflict = firstConflict(columns);
    if (!conflict) break;
    const { lane, row, time } = conflict;
    const { agent, items } = agenda[lane];
    const index = columns[lane].indexOf(String(row));
    const from = planTimes[index];
    const hint = planHint(state);
    assert.ok(planError(state).startsWith('в ' + time + ' '));
    assert.ok(hint.includes(items[row]));
    assert.ok(hint.includes(from) && hint.includes(time));
    assert.ok(hint.includes(['вашем столбце', 'моём столбце', 'столбце агента Хомы'][lane]));
    state.values[agent + ' ' + from] = columns[lane][row];
    state.values[agent + ' ' + time] = columns[lane][index];
  }
  assert.equal(firstConflict(planColumns(state)), null);
  assert.equal(planError(state), '');
  assert.match(planHint(state), /Запустить план/);
  assert.deepEqual(planStart, initial);
});

test('две согласованные карточки с неверным временем не подтверждают план', () => {
  const state = { values: {} };
  for (const { agent } of agenda) {
    planTimes.forEach((time, i) => { state.values[agent + ' ' + time] = ['0', '1', '3', '2'][i]; });
  }
  assert.deepEqual(firstConflict(planColumns(state)), { lane:0, row:2, time:'9:20' });
  assert.match(planError(state), /9:20.*табло/);
});
