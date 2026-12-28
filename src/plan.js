import { agenda } from './scenario.js';

// Столбцы идут в порядке agenda. Каждый индекс обозначает действие агента.
export const planTimes = ['9:00', '9:10', '9:20', '9:30'];
export const planStart = [
  ['2', '0', '3', '1'],
  ['1', '3', '0', '2'],
  ['3', '2', '1', '0'],
];

// До первой перестановки в столбце движок хранит его только в planStart.
export function planColumns(state) {
  return agenda.map(({ agent }, lane) => planTimes.map((time, row) =>
    state.values[agent + ' ' + time] ?? planStart[lane][row]));
}

export function firstConflict(columns) {
  for (const [row, time] of planTimes.entries()) {
    const lane = columns.findIndex(column => column[row] !== String(row));
    if (lane !== -1) return { row, lane, time };
  }
  return null;
}

// В каждой строке своё объяснение для первого агента, у которого сбилось время.
const reasons = [
  ['нужно подать питание, иначе у дежурного не будет связи.',
    'агент Дайл проверяет модули одновременно с подачей питания.',
    'нужно согласовать окно обслуживания до приёма смены.'],
  ['пора принять смену, иначе ночная смена не сможет уйти домой.',
    'для приёма смены нужен зелёный сигнал. Агент Дайл держит кнопку.',
    'дежурный ждёт от агента Хомы подтверждения, что смена принята.'],
  ['начинается запись на табло. Только сейчас есть свободное питание.',
    'нужно снизить охлаждение, чтобы хватило питания на запись.',
    'нужно открыть окно обслуживания. Только тогда можно снизить охлаждение.'],
  ['у входа уже гости. Проверьте, видно ли поздравление на табло.',
    'запись завершена. Пора вернуть охлаждение.',
    'охлаждение снова работает. Пора закрыть окно обслуживания.'],
];

export function planError(state) {
  const conflict = firstConflict(planColumns(state));
  if (!conflict) return '';
  const { row, lane, time } = conflict;
  return 'в ' + time + ' ' + reasons[row][lane];
}

export function planHint(state) {
  const columns = planColumns(state);
  const conflict = firstConflict(columns);
  if (!conflict) return 'все три заявки учтены. Нажмите «Запустить план».';
  const { row, lane, time } = conflict;
  const from = columns[lane].indexOf(String(row));
  const who = ['в вашем столбце', 'в моём столбце', 'в столбце агента Хомы'][lane];
  return who + ' нажмите «' + agenda[lane].items[row] + '» (' + planTimes[from]
    + '), затем карточку на ' + time + '. Они поменяются местами.';
}
