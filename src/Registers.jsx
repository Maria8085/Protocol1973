import { useState } from 'react';
import { Button, useGame } from './ui.jsx';
import DailHint from './DailHint.jsx';
import vault from '../art/scenes/vault.webp';
import './vault.css';
import './registers.css';

const volumes = [
  { id: 'a', volume: 'I', date: '30.12.2025', number: '041', time: '22:10', end: '22:24', cloth: '#774137' },
  { id: 'b', volume: 'II', date: '29.12.2025', number: '074', time: '21:40', cloth: '#265954' },
  { id: 'c', volume: 'III', date: '30.12.2025', number: '074', time: '23:58', end: '00:06', cloth: '#354e6e' },
];

// Цифры остаются рукописными даже на устройствах без подходящих шрифтов.
const strokes = {
  0: 'M6 2C1 1-2 17 4 17S12 0 5 2',
  1: 'M0 8Q5 5 7 2L5 17',
  2: 'M0 6C4-1 12 1 7 8Q4 13 0 16Q4 15 9 17',
  3: 'M1 4C10-2 12 4 3 9C16 6 6 23 0 15',
  4: 'M4 1 0 11H10M8 3 6 17',
  5: 'M10 2Q5 3 3 2L1 9C11 4 11 19 0 17',
  7: 'M0 4Q5 1 9 2Q4 10 2 17M1 10 8 9',
  8: 'M3 8C-1 6 3 0 8 2C13 5-2 11 0 15C3 21 15 15 3 8Z',
  9: 'M8 4C6-3-3 9 2 10Q6 11 9 3Q8 10 3 17',
  '.': 'M0 16v.6',
  ':': 'M1 6v.6M0 15v.6',
};

function Ink({ text }) {
  let x = 4;
  const marks = [...text].map((digit, index) => {
    const transform = `translate(${x} ${1 + (index % 3) * .32}) skewX(-5) rotate(${index % 2 ? 2 : -1})`;
    x += /[.:]/.test(digit) ? 5 : 13;
    return <path key={index} d={strokes[digit]} transform={transform} />;
  });
  return <svg className="rg-ink" viewBox={`0 0 ${x} 22`} role="img" aria-label={text}>
    {marks}
  </svg>;
}

function Shelf({ open, inspected }) {
  return <div className="rg-shelf" role="group" aria-label="Журналы на полке. Копии материалов испытаний за 2025 год">
    {volumes.map(book =>
      <button key={book.id} type="button" className="rg-volume" style={{ '--cloth': book.cloth }}
        data-action="book" data-value={book.id} onClick={() => open(book.id)}
        aria-label={`Открыть том ${book.volume}${inspected.has(book.id) ? ', уже осмотрен' : ''}`}>
        <span className="rg-binding">
          <span className="rg-emboss">Копии<br />материалов<br />испытаний</span>
          <span className="rg-brass">ТОМ<b>{book.volume}</b></span>
          <span className="rg-year">2025</span>
        </span>
        {inspected.has(book.id) && <i className="rg-bookmark" aria-hidden="true" />}
      </button>
    )}
  </div>;
}

function Page({ book, lifted }) {
  const covered = book.id === 'a' && !lifted;
  // При повторном открытии тома снятая наклейка не появляется снова.
  const [labelAtOpening] = useState(covered);
  return <div className="rg-open" style={{ '--cloth': book.cloth }}>
    <div className="rg-leaf" aria-hidden="true" />
    <div className="rg-page">
      <div className="rg-paper-head"><b>Журнал сеансов</b><span>Том {book.volume}</span></div>
      <div className="rg-line"><span>Дата</span><Ink text={book.date} /></div>
      <div className="rg-line"><span>№ дела</span>
        <div className="rg-number">
          <span aria-hidden={covered}><Ink text={book.number} /></span>
          {labelAtOpening && <Button action="lift-label" className="rg-label" disabled={lifted}
            aria-hidden={lifted} aria-label="Приподнять ярлычок с номером 074" title="Нажмите на загнутый уголок">
            <Ink text="074" />
          </Button>}
        </div>
      </div>
      <div className="rg-line"><span>Начало</span><Ink text={book.time} /></div>
      <div className="rg-sign" aria-hidden="true">
        {book.end ? <i>Окончен в {book.end}</i> : <span>Архив</span>}
        <svg viewBox="0 0 112 32">
          <path d="M1 25Q15 16 24 3L13 28Q50-8 39 5C2 45 14 12 44 14M34 22Q45 0 42 17C35 36 61-1 49 19Q63 5 58 16C53 24 83 11 97 5Q65 26 22 27L108 15" />
        </svg>
      </div>
    </div>
  </div>;
}

export default function Registers() {
  const { state: { values, inspected, notice }, dispatch } = useGame();
  const [shelved, setShelved] = useState(false);
  const book = !shelved && volumes.find(item => item.id === values.pick);
  function open(value) {
    dispatch({ action: 'book', value });
    setShelved(false);
  }
  return <section className="vt-panel rg-panel" aria-label="Журналы сеансов">
    <div className="vt-head">
      <span className="vt-live"><i />Прямая связь</span>
      <span>Агент Дайл <svg className="vt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h13v12H3zM16 10l5-3v10l-5-3Z" /></svg></span>
      <DailHint value={book?.id || 'shelf'} />
    </div>
    <div className="rg-goal">Когда камера сняла ремонт?<b>Дело № 074 · 30.12.2025</b></div>
    <div className="vt-scene rg-scene" style={{ '--vault': `url(${vault})` }}>
      {book ? <Page book={book} lifted={values.lifted === 'yes'} />
        : <Shelf open={open} inspected={inspected} />}
    </div>
    {notice && book && <div className="vt-tip vt-bad" role="status">{notice}</div>}
    <div className="vt-actions rg-actions">
      {book ? <>
        <button type="button" onClick={() => setShelved(true)}>
          <svg className="vt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m6-6-6 6 6 6" /></svg>
          К полке
        </button>
        <Button action="check" className="vt-primary">Подтвердить время</Button>
      </> : <span>Откройте том и сверьте номер дела и дату на странице.</span>}
    </div>
  </section>;
}
