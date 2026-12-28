import { useState } from 'react';
import { Button, useGame } from './ui.jsx';
import DailHint from './DailHint.jsx';
import { endMinute, journal, reelTray, reels, report, slots, tapeClock } from './archive.js';
import './archive.css';
import RepairPlayback from './RepairPlayback.jsx';
import RepairScene from './RepairScene.jsx';
import { duration, evidenceTime, repairFrame, secondReelTime } from './repair.js';

// Фрагменты той же записи. Первое изображение содержит общие градиенты и детали всех трёх кадров.
const stills = {
  heat: { frame: repairFrame(0), viewBox: '229 334 207 92' },
  resume: { frame: repairFrame(evidenceTime), viewBox: '315 395 170 76' },
  ok: { frame: repairFrame(duration), viewBox: '229 334 207 92' },
};

function Cassette({ id, playing }) {
  const film = reels[id];
  return <div className="ar-tape" data-spinning={playing} style={{'--tint':film.ink}}>
    <div className="ar-date"><b>{film.day} {film.month}</b><span>{film.year}</span></div>
    <div className="ar-window" aria-hidden="true"><i /><em /><i /></div>
    <div className="ar-sticker">{film.title}</div>
  </div>;
}

function SpiderMark() {
  return <svg aria-hidden="true" viewBox="0 0 42 42" width="36" height="36" stroke="currentColor" fill="none" strokeWidth="2">
    {[1,-1].map(d => <path key={d} transform={'translate(21 0) scale('+d+' 1)'} d="M2 17 10 11 12 3M3 19 14 15 19 8M4 20 15 22 19 30M4 22 10 28 11 38"/>)}
    <circle cx="21" cy="14" r="3" fill="currentColor"/><ellipse cx="21" cy="23" rx="5" ry="7" fill="currentColor"/>
  </svg>;
}

function Timeline({ minute }) {
  // Две минуты до полуночи и шесть после. Красный участок обозначает пропуск.
  return <div className="ar-timeline" aria-hidden="true">
    <div><span>23:58</span><b>00:00</b><span>00:06</span></div>
    <div className="ar-film">
      {Array.from({ length: endMinute + 2 }, (_, index) =>
        <i key={index} data-missing={index >= 2 && index < minute + 2} />)}
      <u style={{ left: (2 + minute) / (endMinute + 2) * 100 + '%' }} />
    </div>
  </div>;
}

function GapFrames({ minute }) {
  return <div className="ar-gap" role="group" aria-label="Кадры до и после пропуска">
    {[0, minute].map(m => {
      const frame = repairFrame(secondReelTime(m));
      return <figure key={m} data-running={frame.running}>
        <RepairScene frame={frame} viewBox="58 40 630 370" includeDefs={m === 0} />
        <figcaption><time>{tapeClock(m)}</time>{frame.running ? 'Работает' : 'Перегрев'}</figcaption>
      </figure>;
    })}
  </div>;
}

function Transport({ minute, dispatch }) {
  function seek(value) { dispatch({action:'seek-tape',value}); }
  return <div className="ar-transport" role="group" aria-label="Перемотка второй кассеты">
    <div className="ar-shuttle">
      <button type="button" aria-label="На минуту назад" disabled={!minute} onClick={() => seek(minute-1)}>
        <svg viewBox="0 0 24 20" aria-hidden="true"><path d="M12 2v16L1 10zM23 2v16L12 10z"/></svg> 1 мин
      </button>
      <output>{tapeClock(minute)}</output>
      <button type="button" aria-label="На минуту вперёд" disabled={minute === endMinute} onClick={() => seek(minute+1)}>
        1 мин <svg viewBox="0 0 24 20" aria-hidden="true"><path d="M1 2v16l11-8zM12 2v16l11-8z"/></svg>
      </button>
    </div>
    <input type="range" min="0" max={endMinute} step="1" value={minute}
      aria-label="Положение второй кассеты" aria-valuetext={tapeClock(minute)}
      onChange={event => seek(Number(event.target.value))} />
  </div>;
}

export function Calendar() {
  const { state: { phase, values, order, notice }, dispatch } = useGame();
  const [picked, setPicked] = useState(null);
  if (phase === 2) return <RepairPlayback />;
  const remote = phase === 1 && !values.local;
  const ready = order.every(Boolean);
  const available = reelTray.filter(id => !order.includes(id));
  const minute = values.minute ?? 0;
  function exchange(slot, id) {
    if (phase) return;
    if (id && order[slot] !== id) dispatch({action:'place-reel', field:id, value:slot});
    setPicked(null);
  }
  function drag(e,id) {
    e.dataTransfer.setData('text/plain',id);
    e.dataTransfer.effectAllowed = 'move';
    setPicked(id);
  }
  const actionHint = values.local
    ? minute ? 'Перемотайте вторую кассету к полуночи. Красным отмечен пропуск.'
      : 'Обе части состыкованы. Теперь запись идёт без пропусков.'
    : picked ? 'Выберите гнездо. Кассеты можно поменять местами.'
    : ready ? 'Проверьте порядок лент и запустите запись.'
    : 'Выберите кассету, затем гнездо. Сверяйтесь со временем сеанса.';
  return <section className="ar-panel ar-player" data-blocked={remote} aria-label="Архивный проигрыватель">
    <div className="ar-top">
      <b>Архив · № 074</b>
      <span>{remote ? 'Внешнее управление' : values.local ? 'Ручное управление' : 'Камера у стенда'}</span>
      <DailHint value={picked} />
    </div>
    <div className="ar-monitor" key={phase}>
      <div className="ar-counter">
        <small>30 дек · 23:58 — 31 дек · 00:06</small>
        <b>{minute ? 'Пропуск · '+minute+' мин' : 'Сеанс · 8 мин'}</b>
      </div>
      <Timeline minute={minute} />
    </div>
    {remote ? <GapFrames minute={minute} /> : <div className="ar-deck" role="group" aria-label="Гнёзда проигрывателя">
      {slots.map((label,i) => {
        const id=order[i];
        return <button type="button" className="ar-slot" key={label} disabled={!!phase}
          onClick={() => picked ? exchange(i,picked) : id && setPicked(id)}
          draggable={!!id && !phase} onDragStart={e => drag(e,id)}
          onDragOver={e => { if (!phase && picked) e.preventDefault(); }}
          onDrop={e => { e.preventDefault(); exchange(i,picked); }}
          aria-label={label+(id ? ' · '+reels[id].day+' '+reels[id].month : ' · пусто')}
          aria-pressed={!!id && id===picked}>
          <b>{label}</b>
          {id ? <Cassette id={id} playing={!!phase && !minute} /> : <span className="ar-empty" aria-hidden="true">+</span>}
        </button>;
      })}
    </div>}
    {remote ? <div className="ar-intrusion" role="alert">
      <SpiderMark/><div><b>Паук перемотала вторую кассету</b>
        <span>Запись сразу перескакивает с полуночи на 00:04. Кто вернул стенд в строй, не видно.</span></div>
    </div> : values.local ? <Transport minute={minute} dispatch={dispatch} /> : <div className="ar-bin">
      {available.map(id => <button key={id} className="ar-free" type="button" draggable
        onDragStart={e => drag(e,id)} onClick={() => setPicked(id === picked ? null : id)}
        aria-pressed={picked===id} aria-label={'Кассета '+reels[id].day+' '+reels[id].month}>
        <Cassette id={id} />
      </button>)}
      {!available.length && <div className="ar-track" aria-hidden="true">
        <span>Первая лента · 2 мин</span><i/><span>Вторая лента · 6 мин</span>
      </div>}
    </div>}
    <div className="ar-footer">
      <span role="status" data-error={!!notice}>{remote ? 'Отключите внешнее управление, чтобы вернуть пропущенные минуты.' : notice || actionHint}</span>
      {remote ? <Button action="local-control">Взять управление</Button> :
        <button type="button" disabled={!ready} onClick={() => {setPicked(null);dispatch({action:'check'});}}>
          {phase ? 'Соединить записи' : 'Воспроизвести'}
        </button>}
    </div>
  </section>;
}

export function Conclusion() {
  const [replay, setReplay] = useState(false);
  const { state: { phase, values, notice }, dispatch } = useGame();
  if (phase) return <section className="ar-panel ar-report" aria-label="Исправленный отчёт">
    <div className="ar-top"><b>Дело № 074</b><span>Ремонт стенда</span><DailHint /></div>
    <div className="ar-paper ar-corrected">
      <div><strong>Отчёт о ремонте</strong><em>Копия исправлена</em></div>
      <del>{report.find(item => item.id === values.claim).text}</del>
      <b>00:03 · {journal.find(item => item.id === values.proof).text}</b>
      <p>00:03. Мастер № 001 продолжает ремонт. Вывод об отказе мастера опровергнут.</p>
    </div>
    <div className="ar-ready">
      <b>Файл 9 из 10 · Психологическая устойчивость</b>
      <span>Агент Хома расшифровывает последнюю запись из архива склада. Агент Дайл несёт «Парадокс» к считывателю.</span>
    </div>
    <div className="ar-footer"><span>Канал «Инкогнито»</span><Button action="call-reader">Вызвать агента Дайл</Button></div>
  </section>;
  if (replay) return <RepairPlayback onReturn={() => setReplay(false)} />;
  const complete = values.claim && values.proof;
  const hint = complete ? 'Приложите кадр к спорной строке.'
    : values.claim ? 'На каком кадре видно, кто чинил стенд?'
    : 'Найдите одну ложную фразу в отчёте.';
  function line(field, item, index) {
    const active = values[field] === item.id;
    return <button type="button" key={item.id} aria-pressed={active}
      onClick={() => dispatch({action:'evidence', field, value:item.id})}>
      <b>{item.time || '0'+(index+1)}</b>
      {field === 'proof' && <RepairScene {...stills[item.id]} includeDefs={index === 0} />}
      <span>{item.text}</span>
      <i aria-hidden="true">{active ? '✓' : ''}</i>
    </button>;
  }
  return <section className="ar-panel ar-report" aria-label="Сверка отчёта с записью камеры 04">
    <div className="ar-top"><b>Дело № 074</b><span>Ремонт стенда</span><DailHint /></div>
    <div className="ar-paper" role="group" aria-label="Выберите ошибку в отчёте">
      <div><strong>1. Где ошибка в отчёте?</strong><em>Утверждено</em></div>
      {report.map((item,i) => line('claim',item,i))}
    </div>
    <div className="ar-log" role="group" aria-label="Выберите кадр с камеры 04">
      <strong>2. Каким кадром докажем ошибку?</strong>
      {journal.map((item,i) => line('proof',item,i))}
    </div>
    <div className="ar-footer">
      <span role="status" data-error={!!notice}>{notice || hint}</span>
      <button type="button" onClick={() => setReplay(true)}>Пересмотреть запись</button>
      <Button action="check" disabled={!complete}>Оспорить отчёт</Button>
    </div>
  </section>;
}
