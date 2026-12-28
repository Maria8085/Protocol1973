// Внутренний склад списывает стоимость привода и доставку из одного резерва.
export const allowance = 1270;
export const lots = [
  { id:'a', label:'А', price:990, shipping:0, damaged:true },
  { id:'b', label:'Б', price:1000, shipping:280 },
  { id:'c', label:'В', price:1160, shipping:100 },
];

export const parts = [
  { id:'left', long:false, clips:1 },
  { id:'middle', long:true, clips:2 },
  { id:'right', long:false, clips:2 },
];

const rubles = new Intl.NumberFormat('ru-RU', { useGrouping:'always' });
export const money = n => rubles.format(n) + ' ₽';

export function orderIssue({ values, inspected }) {
  const lot = lots.find(item => item.id === values.pick);
  if (!lot) return 'Выберите привод на складе.';
  if (!inspected.has(lot.id)) return 'Узнайте стоимость доставки в подвал.';
  if (lot.damaged) return 'У этого привода сломана защёлка. Он не удержится в лотке.';
  const extra = lot.price + lot.shipping - allowance;
  return extra > 0 ? 'С доставкой не хватает ' + money(extra) + '. Посмотрите другой лот.' : '';
}

export function fitIssue({ values, inspected }) {
  const part = parts.find(item => item.id === values.pick);
  if (!part) return 'Выберите привод из ящика.';
  if (!inspected.has(part.id)) return 'Поверните привод и посмотрите, как он крепится.';
  if (part.long) return 'Слишком длинный корпус. Крышка лотка не закроется.';
  return part.clips === 2 ? '' : 'Одна защёлка. При запуске привод выскочит из паза.';
}
