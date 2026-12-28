export const reels = {
  d30: { day:'30', month:'ДЕК', year:2025, title:'Камера у стенда', ink:'#ffc777' },
  d31: { day:'31', month:'ДЕК', year:2025, title:'Камера у стенда', ink:'#89d9be' },
};
export const slots = ['Начало', 'Продолжение'];
export const reelTray = ['d31','d30'];
export const reelOrder = ['d30','d31'];
export const endMinute = 6;
export const tapeClock = minute => '00:' + String(minute).padStart(2, '0');

export function placeReel(state, reel, slot) {
  if (state.phase || !reelOrder.includes(reel) || !slots[slot]) return;
  const from = state.order.indexOf(reel);
  if (from >= 0) state.order[from] = state.order[slot] ?? null;
  state.order[slot] = reel;
  state.notice = '';
}

export function tapeIssue({ phase, values, order }) {
  if (reelOrder.some((id,i) => order[i] !== id)) {
    return order.includes(null) ? 'Установите обе кассеты.' : 'Сеанс начался 30 декабря. Поменяйте кассеты местами.';
  }
  if (!phase) return '';
  if (!values.local) return 'Переключите проигрыватель на ручное управление.';
  if (values.minute !== 0) return 'Между частями ещё есть пропуск. Верните вторую ленту к полуночи.';
  return '';
}

export const report = [
  { id:'pause', text:'Из-за перегрева работа остановилась.' },
  { id:'quit', text:'Объект 001 отказался продолжать ремонт.' },
  { id:'done', text:'К концу сеанса оборудование работало.' },
];
export const journal = [
  { id:'heat', time:'23:58', text:'Стенд отключился из-за перегрева.' },
  { id:'resume', time:'00:03', text:'Мастер № 001 ставит новый вентилятор.' },
  { id:'ok', time:'00:06', text:'Стенд прошёл испытание.' },
];

export function reportIssue({ claim, proof }) {
  if (!claim) return 'Выберите спорную строку в отчёте.';
  if (!proof) return 'Укажите кадр с камеры, который опровергает эту фразу.';
  if (claim === 'pause') return 'Остановку подтверждает защита от перегрева в 23:58. Ищите ошибку в другой строке.';
  if (claim === 'done') return 'В 00:06 стенд прошёл испытание. Этот вывод верен.';
  if (claim !== 'quit') return 'Выберите строку в отчёте.';
  if (proof === 'heat') return 'Перегрев объясняет остановку. Что сделал сам Объект после неё?';
  if (proof !== 'resume') return 'Стенд исправен, но кто его починил? Нужен кадр, на котором виден сам мастер.';
  return '';
}
