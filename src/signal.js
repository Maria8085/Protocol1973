// Время прохождения узла в миллисекундах. Станция — точка отсчёта.
export const signalBudget = 8;
export const maxSignal = 4;
export const signalNodes = [
  { id: 'start', kind: 'client', label: 'Ноутбук', delay: 0 },
  { id: 'A', kind: 'port', label: 'Коммутатор A', delay: 1 },
  { id: 'B', kind: 'port', label: 'Развилка B', delay: 1 },
  { id: 'E', kind: 'port', label: 'Коммутатор E', delay: 1 },
  { id: 'G', kind: 'port', label: 'Коммутатор G', delay: 1 },
  { id: 'H', kind: 'port', label: 'Коммутатор H', delay: 2 },
  { id: 'P', kind: 'port', label: 'Коммутатор P', delay: 1 },
  { id: 'C', kind: 'amplifier', label: 'Усилитель C', delay: 1 },
  { id: 'D', kind: 'gate', label: 'Шлюз D', delay: 5 },
  { id: 'F', kind: 'amplifier', label: 'Усилитель F', delay: 1 },
  { id: 'M', kind: 'port', label: 'Коммутатор M', delay: 2 },
  { id: 'J', kind: 'port', label: 'Коммутатор J', delay: 1 },
  { id: 'K', kind: 'port', label: 'Коммутатор K', delay: 1 },
  { id: 'L', kind: 'port', label: 'Коммутатор L', delay: 1 },
  { id: 'N', kind: 'port', label: 'Коммутатор N', delay: 1 },
  { id: 'end', kind: 'rack', label: 'Сервер', delay: 1 },
];
export const amplifiers = signalNodes.filter(node => node.kind === 'amplifier');
export const signalEdges = [
  ['start','A'], ['A','B'], ['B','E'], ['B','C'],
  ['B','G'], ['G','H'], ['H','F'], ['H','P'], ['P','end'],
  ['C','G'], ['C','D'], ['D','F'], ['F','end'],
  ['A','M'], ['M','C'], ['M','J'], ['C','J'],
  ['J','K'], ['K','L'], ['L','F'], ['L','N'], ['N','end'],
];

export function adjacent(a, b) {
  return signalEdges.some(([x,y]) => (x === a && y === b) || (x === b && y === a));
}

const devices = new Map(signalNodes.map(node => [node.id, node]));

// Усилителю достаточно одного деления на входе. После обрыва усиливать нечего.
export function traceSignal(order) {
  let level = maxSignal, delay = 0, lost = -1, over = -1;
  const powered = new Set();
  for (const [i, id] of order.entries()) {
    const node = devices.get(id);
    delay += node.delay;
    if (delay > signalBudget && over < 0) over = i;
    if (id === 'start' || !level) continue;
    if (node.kind === 'amplifier') {
      powered.add(id);
      level = maxSignal;
    } else if (--level === 0) lost = i;
  }
  let loss = '';
  if (lost >= 0) {
    const at = order[lost] === 'end' ? 'у сервера' : 'на узле ' + order[lost];
    const next = amplifiers.find(node => !powered.has(node.id));
    const back = firstDetour(order)?.from;
    const recovery = back === 'C' ? 'Нажмите C и сверните к J.'
      : back === 'J' ? 'Нажмите J и сверните к K.'
      : back === 'A' ? 'Нажмите A и сверните к B.'
      : next && back ? `От ${back} идите на усилитель ${next.id}.`
      : 'От F идите прямо к серверу.';
    loss = `Сигнал затух ${at}. ` + recovery;
  }
  return { level, delay, lost, over, powered, loss };
}

export function signalError(order, trace = traceSignal(order)) {
  if (order.at(-1) !== 'end') return 'Сигнал ещё не дошёл до сервера.';
  const { loss, delay } = trace;
  if (loss) return loss;
  if (delay > signalBudget) return `Задержка ${delay} мс при лимите ${signalBudget} мс. Сервер не дождался сигнала.`;
  return '';
}

// Исправляем первый неверный поворот, даже если игрок уже дошёл до F или сервера.
// У M три разных входа. От A, C и J нужно возвращаться в разные точки.
const detours = {
  AM: [
    'Через M теряем лишнюю миллисекунду. Вернитесь к A.',
    'После M не уложимся в 8 мс. Нажмите A, затем B и C.',
  ],
  BE: ['Дальше стена. Могу постучать, но лучше вернуться к B.', 'Нажмите B, оттуда идите к усилителю C.'],
  BG: ['На пути от B через G пропустили усилитель. Вернитесь к B и сверните к C.',
    'Нажмите B, затем C. Оттуда можно уйти как вверх, так и вниз.'],
  CD: ['Шлюз D забирает 5 мс. От C есть два обхода побыстрее.',
    'Нажмите C. Попробуйте J, K и L или верхнюю линию через G и H.'],
  CM: ['Из-за крюка через M сигнал гаснет у L. Нажмите C, оттуда идите сразу к J.',
    'Нажмите C, затем сразу J. Дальше идите через K и L к усилителю F.'],
  JM: ['От J мы свернули к ноутбуку. Вернитесь к J и идите вправо.',
    'Нажмите J, затем K, L и F.'],
  HP: ['Через P до сервера дойдёт разве что тишина. Вернитесь к H и сверните к F.'],
  LN: ['Перед N оставалось одно деление. Вернитесь к L и направьте сигнал на F.'],
};

function firstDetour(order) {
  for (let i = 1; i < order.length; i++) {
    const from = order[i-1], to = order[i];
    if (from === 'F' && to !== 'end') {
      return { from, tips: ['Мы уже были у F. Нажмите F и оттуда идите прямо к серверу.'] };
    }
    const tips = detours[from + to];
    if (tips) return { from, tips };
  }
  return null;
}

export function signalHint(order, more) {
  const here = order.at(-1);
  if (!here || here === 'start') return 'Наш кабель подключён к A. Нажмите на него, дальше загорятся доступные линии.';
  const detour = firstDetour(order);
  if (detour) return (more && detour.tips[1]) || detour.tips[0];
  if (here === 'A') return more
    ? 'Выберите B. До усилителя C доберёмся за 3 мс.'
    : 'К усилителю C ведут две короткие дороги. Сравните задержки на B и M.';
  if (here === 'B') return more
    ? 'От B идите прямо к усилителю C.'
    : 'До первого усилителя осталось одно соединение. Сверху кабель выглядит заманчиво, но сигнал там слабеет.';
  if (here === 'C') return more
    ? 'От C до F можно пройти через G и H или через J, K и L. Оба обхода укладываются в лимит.'
    : 'Сигнал снова на полную. Оставьте 1 мс на сервер, ещё 1 мс на F. На дорогу между усилителями есть 3 мс.';
  if (here === 'end') return 'Сигнал устойчивый, в лимит уложились. Жмите «Подключиться».';
  if (here === 'F') return 'Осталась одна миллисекунда. Как раз на последний шаг к серверу.';
  if (here === 'G') return 'Дальше по верхней линии к H. Там снова будет выбор.';
  if (here === 'H' || here === 'L') return 'Напрямую до сервера мощности не хватит. Здесь пора свернуть к усилителю F.';
  return 'Держитесь нижней линии до L. Оттуда можно выйти ко второму усилителю.';
}
