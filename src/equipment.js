// Порядок запуска и показания щита одинаковы в игровом движке и на станции.
export const firstRun = ['session', 'fetch', 'unpack', 'display'];
export const restoredRun = [...firstRun, 'verify'];

export function diagnoseRun(order, phase) {
  const commands = phase ? restoredRun : firstRun;
  const done = new Set();
  for (const [index, key] of order.entries()) {
    let error = '';
    if (!commands.includes(key) || done.has(key)) error = 'Проверьте состав команды.';
    else if (key === 'fetch' && !done.has('session')) error = 'Сеанс ещё не открыт.';
    else if ((key === 'verify' || key === 'unpack') && !done.has('fetch')) error = 'Архив ещё не получен.';
    else if (key === 'unpack' && phase && !done.has('verify')) error = 'Перед распаковкой нужна проверка архива.';
    else if (key === 'display' && !done.has('unpack')) error = 'Архив ещё не распакован.';
    if (error) return { index, error: 'Строка ' + (index + 1) + '. ' + error };
    done.add(key);
  }
  if (order.length < commands.length) return { index: order.length, error: 'Добавьте оставшиеся строки.' };
  return null;
}

export const banks = [
  { id: 'A', label: 'А', capacity: 4 },
  { id: 'B', label: 'Б', capacity: 5 },
];
export const modules = [
  { key: 'archive', label: 'Архив', load: 4 },
  { key: 'cool', label: 'Охлаждение', load: 3 },
  { key: 'link', label: 'Связь', load: 2 },
];

export function powerStatus(values) {
  const sources = banks.map(bank => {
    const used = modules.reduce((sum, item) => values[item.key] === bank.id ? sum + item.load : sum, 0);
    return { ...bank, used, overload: used > bank.capacity };
  });
  const missing = modules.filter(item => !banks.some(bank => bank.id === values[item.key]));
  const fault = sources.find(bank => bank.overload);
  const error = fault ? 'Резерв ' + fault.label + ' перегружен на ' + (fault.used - fault.capacity) + '. Переключите модуль.'
    : missing.length ? 'Выберите источник для каждого модуля.' : '';
  return { sources, missing, fault, error };
}
