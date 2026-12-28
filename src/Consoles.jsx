import { playEffect } from './missionSounds.js';
import { useEffect, useRef, useState } from 'react';
import { Button, useGame } from './ui.jsx';
import DailHint from './DailHint.jsx';
import { code } from './scenario.js';
import { diagnoseRun, modules, powerStatus } from './equipment.js';
import './consoles.css';

const icons = {
  undo: 'm9 5-6 6 6 6M4 11h10a6 6 0 0 1 6 6v2',
  reset: 'M4 4v6h6M4 10a8.6 8.6 0 1 1 1 7',
  up: 'm6 15 6-6 6 6', down: 'm6 9 6 6 6-6', plus:'M12 5v14M5 12h14',
  ok: 'm4 12 5 5 11-11', play: 'M6 4v16l13-8Z', terminal:'m3 5 7 7-7 7M12 19h9',
  power:'M12 2v10M6.5 5.5a9 9 0 1 0 11 0', bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
  battery:'M3 5h16v14H3zM22 10v4M7 9v6M11 9v6M15 9v6',
  session:'M10 4h10v16H10M2 12h13m-5-5 5 5-5 5',
  fetch:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  unpack:'m3 7 9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10M8 5l9 4',
  display:'M3 4h18v13H3zM12 17v4M8 21h8M7 8l3 2-3 3m6 0h3',
  verify:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 11l3 3 5-6',
};
function Icon({ name }) {
  return <svg className="eq-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>;
}

const pending = ['display', 'fetch', 'unpack', 'session'];
const verbs = { session:'OPEN', fetch:'GET', unpack:'UNPACK', display:'SHOW', verify:'VERIFY' };
const executing = {
  session:'Сеанс открыт', fetch:'Архив получен', unpack:'Архив распакован',
  display:'Вывод на экран', verify:'Целостность подтверждена',
};

export function Algorithm() {
  const { state, dispatch } = useGame();
  const { order, phase, notice } = state;
  const [cursor, setCursor] = useState(null);
  const dragged = useRef(null);
  const [target, setTarget] = useState(null);
  const busy = cursor !== null;
  const rows = [...order, ...pending.filter(key => !order.includes(key))];
  const ready = order.length === rows.length;
  const problem = diagnoseRun(order, phase);
  const failed = notice && problem ? problem.index : -1;
  // Первое подключение перехватывают сразу после получения архива.
  const end = problem?.index ?? (phase ? order.length - 1 : order.indexOf('fetch'));

  useEffect(() => {
    if (!busy || state.debug) return;
    const timer = window.setTimeout(() => {
      if (cursor < end) setCursor(cursor + 1);
      else {
        setCursor(null);
        dispatch({ action:'check' });
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [busy, cursor, end, state.debug, dispatch]);

  function run() {
    if (!ready || busy) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) dispatch({ action:'check' });
    else setCursor(0);
  }
  function move(field, value) {
    if (!busy) dispatch({ action:'move-order', field, value });
  }
  function drop(index) {
    if (dragged.current) move(dragged.current, index);
    dragged.current = null;
    setTarget(null);
  }
  let status = phase && order.at(-1) === 'verify' ? 'Распаковка заблокирована. Нужна проверка целостности.'
    : ready ? `Все ${order.length === 4 ? '4 команды' : '5 команд'} на месте. Запустите подключение.` : 'Выбирайте строки в порядке выполнения.';
  if (notice) status = notice;
  if (busy) status = cursor === problem?.index ? problem.error : executing[order[cursor]] + '…';

  return <section className="eq-panel cmd-panel" aria-label="Команда доступа к архиву">
    <div className="eq-top">
      <Icon name="terminal" /><strong>archive.cmd</strong>
      <span className="cmd-host">10.73.0.53</span>
      <DailHint className="eq-help" disabled={busy} />
    </div>
    <div className="cmd-head"><span>{phase ? 'Сценарий изменён' : 'Порядок запуска'}</span>
      <b>{order.length} / {rows.length}</b>
    </div>
    <div className="cmd-rows">
      {rows.map((key, index) => {
        const picked = index < order.length;
        const active = cursor === index;
        const passed = busy ? index < cursor : index < failed;
        const bad = busy ? active && problem?.index === index : index === failed;
        const classes = ['cmd-row', picked && 'picked', key === 'verify' && 'inserted',
          active && 'current', passed && 'passed', bad && 'bad', !busy && target === index && 'drop'].filter(Boolean).join(' ');
        return <div key={key} className={classes} draggable={!busy && picked}
          onDragStart={e => { dragged.current = key; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', key); }}
          onDragOver={e => { if (dragged.current && picked) { e.preventDefault(); setTarget(index); } }}
          onDrop={e => { e.preventDefault(); if (picked) drop(index); }}
          onDragEnd={() => { dragged.current = null; setTarget(null); }}>
          <span className="cmd-index" aria-hidden="true">{passed ? <Icon name="ok" /> : picked ? '0' + (index + 1) : '··'}</span>
          <div className="cmd-item">
            <Icon name={key} />
            <span className="cmd-verb">{verbs[key]}</span>
            <span className="cmd-label">{code[key]}</span>
            {picked ? <div className="cmd-arrows">
              {['up','down'].map(dir => {
                const label = (dir === 'up' ? 'Выше' : 'Ниже') + ' · ' + code[key];
                return <button type="button" key={dir} aria-label={label}
                  disabled={busy || (dir === 'up' ? index === 0 : index === order.length - 1)}
                  onClick={() => move(key, dir)}><Icon name={dir} /></button>;
              })}
            </div> : <Button action="order" value={key} aria-label={code[key]} className="cmd-add"><Icon name="plus" /></Button>}
          </div>
        </div>;
      })}
    </div>
    <div className="eq-status" role="status" data-error={Boolean(busy ? cursor === problem?.index : failed >= 0)}>
      <Icon name="terminal" />{status}
    </div>
    <div className="eq-actions">
      {!phase && <Button action="undo-order" aria-label="Шаг назад" disabled={!order.length || busy}><Icon name="undo" /></Button>}
      <Button action="reset" aria-label="Сбросить порядок" disabled={!order.length || busy}><Icon name="reset" /></Button>
      <button type="button" className="eq-submit" disabled={!ready || busy} onClick={run}>
        <Icon name="play" />{busy ? 'Подключение…' : 'Подключиться'}
      </button>
    </div>
  </section>;
}

function Machine({ moduleId }) {
  return <svg className="power-machine" aria-hidden="true" viewBox="0 0 68 36">
    <rect x="1" y="1" width="66" height="34" rx="4" fill="#09121f" stroke="#64768a" />
    {moduleId === 'archive' && [4,14,24].map(y => <g key={y} transform={'translate(4 '+ y +')'}>
      <rect width="60" height="8" rx="1" fill="#334355" stroke="#112030" />
      <path d="M5 3h34m-34 2h34" stroke="#0c1722" />
      <path d="M48 4h4m2 0h3" stroke="currentColor" strokeWidth="2" />
    </g>)}
    {moduleId === 'cool' && [18,50].map(x => <g key={x} transform={'translate('+x+' 18)'}>
      <circle r="14" fill="#192b3b" stroke="#53677e" />
      <g className="power-fan">
        {[0,60,120,180,240,300].map(angle => <path key={angle} transform={'rotate('+angle+')'} fill="currentColor" d="M0-2Q-4-10 3-12Q10-11 7-7Q4-8 2-2Z" />)}
        <circle r="3" fill="#9ba9b6" />
      </g>
    </g>)}
    {moduleId === 'link' && <>
      <path d="M5 6h58v24H5z" fill="#36485a" />
      {[7,21,35,49].map(x => <g key={x} transform={'translate('+x+' 10)'}>
        <path d="M0 4h3V1h6v3h3v10H0Z" fill="#0b1623" stroke="#8292a3" />
        <path d="M2 11h8" stroke="#ab8b59" strokeWidth="2" strokeDasharray="1" />
        <path d="M0 17h4m1 0h3" stroke="currentColor" strokeWidth="2" />
      </g>)}
    </>}
  </svg>;
}

function Bank({ bank }) {
  const { label, id, capacity, used, overload } = bank;
  return <div className="power-bank" data-bank={id} data-fault={overload}>
    <div><Icon name="battery" />Резерв {label}<strong>{used} / {capacity}</strong></div>
    <span aria-hidden="true">{Array.from({ length:capacity }, (_, i) => <i key={i} className={i < used ? 'lit' : ''} />)}</span>
  </div>;
}

export function ReservePower() {
  const { state, dispatch } = useGame();
  const { sources, missing, fault, error } = powerStatus(state.values);
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!starting || state.debug) return;
    const timer = window.setTimeout(() => {
      dispatch({ action:'check' });
      setStarting(false);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [starting, state.debug, dispatch]);

  const status = starting ? 'Резерв подключён. Запуск стойки…' : fault ? error
    : missing.length ? 'Для каждого модуля выберите А или Б.' : 'Нагрузка в норме. Можно подать питание.';
  return <section className="eq-panel power-panel" aria-label="Распределение питания" data-starting={starting}>
    <div className="eq-top">
      <Icon name="bolt" /><strong>{starting ? 'Стойка на резерве' : 'Основное питание отключено'}</strong>
      <DailHint className="eq-help" disabled={starting} />
    </div>
    <div className="power-banks">{sources.map(source => <Bank key={source.id} bank={source} />)}</div>
    <div className="power-rack">
      {modules.map(item => {
        const selected = state.values[item.key];
        const toggle = bank => {
          const label = item.label + ' · резерв ' + bank.label;
          return <div className="power-feed" data-bank={bank.id} data-fault={bank.overload} data-active={selected === bank.id}>
            <button type="button" aria-label={label} aria-pressed={selected === bank.id} disabled={starting}
              onClick={() => dispatch({ action:'field', field:item.key, value:selected === bank.id ? '' : bank.id })}>
              {bank.label}
            </button>
          </div>;
        };
        return <div className="power-line" key={item.key} data-bank={selected} data-fault={Boolean(fault && selected === fault.id)}>
          {toggle(sources[0])}
          <div className="power-unit">
            <Machine moduleId={item.key} /><strong>{item.label}</strong><span><Icon name="bolt" />{item.load}</span>
          </div>
          {toggle(sources[1])}
        </div>;
      })}
    </div>
    <div className="eq-status" role="status" data-error={Boolean(fault)}>
      <Icon name={fault ? 'bolt' : missing.length ? 'terminal' : 'ok'} />{status}
    </div>
    <div className="eq-actions">
      <button type="button" className="eq-submit" disabled={starting} onClick={() => {
        if (error) {
          dispatch({ action:'check' });
          return;
        }
        setStarting(true);
        playEffect('on');
      }}>
        <Icon name="power" />{starting ? 'Запуск…' : 'Подать питание'}
      </button>
    </div>
  </section>;
}
