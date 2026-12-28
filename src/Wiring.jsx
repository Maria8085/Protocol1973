import { useState } from 'react';
import { useGame } from './ui.jsx';
import DailHint from './DailHint.jsx';
import vault from '../art/scenes/vault.webp';
import './wiring.css';

const leads = [
  { field: 'line1', shape: 'circle', color: '#53baff' },
  { field: 'line2', shape: 'triangle', color: '#ffac50' },
  { field: 'line3', shape: 'square', color: '#e5eee8' },
];
const sockets = ['square', 'circle', 'triangle'];
const names = { circle: 'круг', triangle: 'треугольник', square: 'квадрат' };

function Mark({ shape }) {
  return <svg className="wc-mark" viewBox="0 0 24 24" aria-hidden="true">
    {shape === 'circle' ? <circle cx="12" cy="12" r="8" />
      : shape === 'triangle' ? <path d="M12 3 22 20H2Z" />
      : <rect x="4" y="4" width="16" height="16" rx="1" />}
  </svg>;
}

function Standby({ connect }) {
  return <div className="wc-standby">
    <svg className="wc-glasses" viewBox="0 0 136 62" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 25 36 7h12M129 25 100 7H88" opacity=".58" />
      <path fill="#18374d" d="M4 23Q29 19 56 23Q68 25 80 23Q107 19 132 23V31L128 33L123 49Q121 55 113 55H90Q82 55 79 48L73 35Q68 31 63 35L57 48Q54 55 46 55H23Q15 55 13 49L8 33L4 31Z" />
      <path d="M17 29H54M82 29H107M21 42l7-7m0 11 11-11" opacity=".55" />
      <rect x="110" y="18" width="19" height="14" rx="4" fill="#081523" />
      <circle cx="119.5" cy="25" r="2.7" fill="#77ffda" stroke="none" />
    </svg>
    <strong>Агент Дайл</strong>
    <span>Подвал · У распределительного щитка</span>
    <button type="button" className="wc-send" data-action="connect-camera" onClick={connect}>
      Подключиться к камере
    </button>
  </div>;
}

function Cables({ values, selected, preview }) {
  return <svg className="wc-cables" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
    {leads.map(({ field, color }, index) => {
      const ghost = selected === field && preview;
      const row = sockets.indexOf(ghost || values[field]);
      if (row === -1) return null;
      const y = 10 + 20 * index;
      const end = 10 + 20 * row;
      const path = `M23 ${y} C49 ${y + 6},51 ${end + 6},77 ${end}`;
      return <g key={field} opacity={ghost ? .65 : 1}>
        <path d={path} stroke="#050b10" strokeWidth="2.8" />
        <path d={path} stroke={color} strokeWidth="1.85" />
        <path d={path} stroke="#fff" strokeWidth=".45" opacity=".6" transform="translate(0 -.46)" />
      </g>;
    })}
  </svg>;
}

function OldLoom() {
  return <svg className="wc-cables wc-broken" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
    {leads.map(({ field, color }, index) => {
      const start = 10 + index * 20;
      const end = 10 + sockets.indexOf(leads[index].shape) * 20;
      const x = 43 + index * 3;
      const path = 'M23 ' + start + ' q14 0 ' + (x-23) + ' 4 M77 ' + end + ' q-16 0 -19 6';
      return <g key={field}>
        <path d={path} stroke="#100f11" strokeWidth="3.1" />
        <path d={path} stroke={color} strokeWidth="1.85" />
        <path d={path} stroke="#372f2a" strokeWidth=".6" strokeDasharray=".6 2 1 4" />
        <path d={'M' + x + ' ' + (start+4) + ' l3 1 m-3 -1 l3 -.4 M58 ' + (end+6) + ' l-3 1 m3 -1 -2.5 2.5'} stroke="#df9256" strokeWidth=".45" />
      </g>;
    })}
  </svg>;
}

function PatchPanel({ selected, select }) {
  const { state: { values, notice, phase }, dispatch } = useGame();
  const [preview, show] = useState(null);
  const complete = leads.every(({ field }) => values[field]);
  function connect(shape) {
    if (!selected) return;
    dispatch({ action: 'field', field: selected, value: shape });
    select(null);
    show(null);
  }
  const hint = !phase ? 'Старые провода переломились на сгибе.'
    : selected ? 'Укажите контакт справа'
    : notice || (complete ? 'Передайте схему агенту Дайл' : 'Выберите запасной провод и контакт с той же меткой');

  return <>
    <div className="wc-feed">
      <div className="wc-case">
        <div className="wc-rail" aria-hidden="true"><i /><span>ЛИНИЯ СЕЙФА</span><i /></div>
        <div className="wc-interior" role="group" aria-label="Контакты линии сейфа">
          {phase ? <Cables values={values} selected={selected} preview={preview} /> : <OldLoom />}
          {leads.map(({ field, shape, color }, index) =>
            <button type="button" className="wc-terminal wc-lead" key={field} data-field={field}
              style={{ '--wc-color': color, gridRow: index + 1 }}
              aria-label={`Провод ${index + 1}, ${names[shape]}${values[field] ? ', подключён к контакту «' + names[values[field]] + '»' : ''}`}
              disabled={!phase} aria-pressed={selected === field}
              onClick={() => { select(selected === field ? null : field); show(null); }}>
              <Mark shape={shape} />
              <span className="wc-plug" aria-hidden="true" />
            </button>
          )}
          {sockets.map((shape, index) => {
            const used = leads.find(({ field }) => values[field] === shape);
            return <button type="button" className="wc-terminal wc-socket" key={shape}
              data-value={shape} style={{ gridRow: index + 1, '--wc-color': used?.color }}
              disabled={!selected} aria-label={`Контакт «${names[shape]}»${used ? ', занят проводом «' + names[used.shape] + '»' : ''}`}
              onPointerEnter={() => show(shape)} onPointerLeave={() => show(null)}
              onFocus={() => show(shape)} onBlur={() => show(null)} onClick={() => connect(shape)}>
              <span className="wc-jack" aria-hidden="true" />
              <Mark shape={shape} />
            </button>;
          })}
        </div>
        <div className="wc-rail"><i /><span className="wc-tape">Временно. До понедельника</span><i /></div>
      </div>
    </div>
    <div className="wc-actions">
      <span role="status" className={notice && !selected ? 'wc-error' : undefined}>{hint}</span>
      {phase ? <button type="button" className="wc-send" disabled={!complete || !!selected}
        data-action="check" onClick={() => dispatch({ action: 'check' })}>Передать схему</button>
        : <button type="button" className="wc-send" onClick={() => dispatch({ action: 'remove-loom' })}>Снять старый жгут</button>}
    </div>
  </>;
}

export default function Wiring() {
  const { state, dispatch } = useGame();
  const [selected, select] = useState(null);
  const live = state.cameraConnected;
  return <section className="wc-monitor" style={{ '--wc-scene': `url(${vault})` }} aria-label="Камера очков агента Дайл">
    <div className="wc-bar">
      <span><i className={live ? 'wc-online' : ''} />{live ? 'Прямая связь' : 'Ожидание'}</span>
      <span>{live ? 'Агент Дайл' : 'Камера очков'}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="6" width="13.5" height="12" rx="2" /><path d="M15.5 10 22 6v12l-6.5-4Z" />
        </svg>
      </span>
      <DailHint value={selected} />
    </div>
    {live ? <PatchPanel selected={selected} select={select} /> : <Standby connect={() => dispatch({ action: 'connect-camera' })} />}
  </section>;
}
