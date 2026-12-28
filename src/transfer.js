// Камера агента Дайл показывает оба параметра на дисплее считывателя.
export const reader = { socket: '2', frequency: 124 };
export const sockets = ['1', '2', '3'];
export const tuning = { min: 116, max: 132, initial: 118 };
export const interruption = 'Отпустите кнопку. На станции уже отменили подключение.';
export const reconnected = 'Агент {позывной}, снова зелёный. Держать кнопку?';
export const holding = 'Индикатор зелёный. Кнопку держу.';
export const retrying = state => state.inspected?.has('transfer-cancel') ?? false;

export function synchronized(values) {
  return values.socket === reader.socket && values.frequency === reader.frequency;
}

export function transferAction(state, action, value, { speak, system, player, external }) {
  const { values, phase } = state;
  if (action === 'check') {
    if (phase === 2 && synchronized(values)) return true;
    state.notice = phase ? 'Сначала ответьте агенту Дайл.' : 'Сверьте гнездо и частоту с дисплеем считывателя.';
    return false;
  }
  if (!phase) {
    if (action === 'transfer-socket' && sockets.includes(value)) {
      values.socket = value;
    } else if (action === 'transfer-frequency') {
      const frequency = Number(value);
      if (!Number.isInteger(frequency) || frequency < tuning.min || frequency > tuning.max) return false;
      values.frequency = frequency;
    } else return false;

    state.notice = '';
    if (synchronized(values)) {
      state.phase = 1;
      system('Станция принимает сигнал считывателя. Индикатор зелёный.');
      if (retrying(state)) speak('Дайл', reconnected);
      else {
        system('На громкой связи у считывателя входящее сообщение со склада.');
        external(interruption);
      }
    } else if (values.socket && values.socket !== reader.socket) {
      state.notice = 'В этом гнезде нет носителя. Сверьте номер с дисплеем считывателя.';
    }
  } else if (phase === 1 && action === 'transfer-cancel') {
    state.phase = 0;
    state.values = {};
    state.inspected ??= new Set();
    state.inspected.add('transfer-cancel');
    state.notice = 'Связь прервана. Настройте станцию заново.';
    player('Агент Дайл, отпускайте кнопку.');
    system('Сигнал считывателя пропал. Настройки сброшены.');
    speak('Дайл', 'Агент {позывной}, кнопку нажимаю заново. Сверьте показания.');
  } else if (phase === 1 && action === 'transfer-hold' && synchronized(values)) {
    state.phase = 2;
    state.notice = '';
    player('Агент Дайл, я вижу ваш сигнал. Держите кнопку!');
    speak('Дайл', holding);
  }
  return false;
}
