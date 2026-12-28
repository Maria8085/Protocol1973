import { playEffect } from './missionSounds.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, useGame } from './ui.jsx';
import { adjacent, amplifiers, maxSignal, signalBudget, signalEdges, signalError, signalNodes, traceSignal } from './signal.js';
import SignalDevices from './SignalDevices.jsx';
import './signal.css';

// Центры устройств в процентах. Для кнопок и кабелей используется одна схема.
const wide = {
  E:[21,17], G:[46,17], H:[67,17], P:[86,17],
  start:[8,49], A:[20,49], B:[32,49], C:[46,49], D:[59,49], F:[72,49], end:[91.7,49],
  M:[24,81], J:[46,81], K:[59,81], L:[72,81], N:[85.5,81],
};
const narrow = {
  E:[24,13], G:[45,13], H:[67,13], P:[87,13],
  start:[9,38], A:[20,53], B:[32,38], C:[45,53], D:[60,43], F:[75,53], end:[91,40],
  M:[20,83], J:[40,83], K:[57,83], L:[73,83], N:[90,83],
};
const flightMs = 820;

function SignalMap({ route, stage, failed, trace }) {
  const map = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const layout = size.width < 400 ? narrow : wide;
  const here = route.at(-1);
  const busy = stage !== 'idle';
  const connected = stage === 'connected';
  const { over, lost, powered } = trace;
  const broken = i => (over >= 0 && i >= over) || (lost >= 0 && i >= lost);
  const pulse = lost < 0 ? route : route.slice(0, lost + 1);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setSize(entry.contentRect);
    });
    observer.observe(map.current);
    return () => observer.disconnect();
  }, []);

  // Длина импульса и путь ответа отсчитываются по экранной длине кабеля.
  function point(id) {
    const [x,y] = layout[id];
    return [x * size.width / 100, y * size.height / 100];
  }
  function cable(a, b) {
    const [x,y] = point(a), [u,v] = point(b);
    // Заводим кабель сбоку, чтобы его не перекрывала подпись стойки.
    if (layout === wide && a === 'N' && b === 'end') {
      const side = size.width * .984;
      return `H${side - 7} l7 -7 V${v + 7} l-7 -7 H${u}`;
    }
    if (x === u || y === v) return `L${u} ${v}`;
    const dy = (v - y) * .14;
    return `L${x} ${y + dy} L${u} ${v - dy} L${u} ${v}`;
  }
  const line = ids => 'M' + point(ids[0]).join(' ') + ids.slice(1).map((id,i) => cable(ids[i], id)).join('');

  return <div ref={map} className="signal-map" role="group" aria-label="Маршрут от ноутбука к серверу">
    <SignalDevices />
    <svg className="signal-wires" aria-hidden="true">
      {signalEdges.map(([a,b]) => {
        const i = route.indexOf(a), j = route.indexOf(b);
        const active = i >= 0 && j >= 0 && Math.abs(i - j) === 1;
        const near = here !== 'end' && ((a === here && j < 0) || (b === here && i < 0));
        const bad = broken(Math.max(i,j)) || b === 'E';
        const style = active ? (bad ? 'bad' : connected ? 'good' : 'chosen') : near ? 'near' : '';
        return <path key={a + b} d={line([a,b])} className={'signal-wire ' + style} />;
      })}
      {route.length > 1 && !failed && !connected && here !== 'E' && (!broken(route.length - 1) || busy) &&
        <path key={stage} d={line(pulse)} className={'signal-pulse ' + stage} pathLength="100" />}
    </svg>
    {signalNodes.map(({id, kind, label, delay}) => {
      const index = route.indexOf(id);
      const on = index >= 0;
      const near = !on && here !== 'end' && adjacent(here, id);
      const missing = failed && kind === 'amplifier' && !powered.has(id);
      const bad = missing || (on && (id === 'E' || broken(index)));
      const description = (on && id !== here ? 'Вернуться · ' : '') + label + (delay ? ' · ' + delay + ' мс' : '');
      const [x,y] = layout[id];
      const classes = ['signal-node', kind, on && 'on', near && 'near', here === id && 'here',
        bad && 'bad', connected && on && 'good'].filter(Boolean).join(' ');
      return <Button key={id} action="node" value={id} className={classes} style={{left:x+'%',top:y+'%'}}
        disabled={busy || (!near && !on)} aria-label={description} aria-pressed={on} title={description}>
        <svg className="signal-device" viewBox={kind === 'client' ? '0 0 88 74' : kind === 'rack' ? '0 0 76 90' : '0 0 64 54'} aria-hidden="true">
          <use href={'#signal-' + kind} />
        </svg>
        <span className="signal-id">{kind === 'client' || kind === 'rack' ? label : id}</span>
        {delay > 0 && <span className="signal-cost">{delay} мс</span>}
      </Button>;
    })}
  </div>;
}

function readout(stage, here, delay, notice) {
  if (stage === 'request') return 'Проверяем маршрут. Ждём ответ сервера…';
  if (stage === 'reply') return 'Сервер ответил. Получаем подтверждение…';
  if (stage === 'connected') return 'Защищённый канал открыт. Получаем первый файл…';
  if (notice) return notice;
  if (delay > signalBudget) return `Лимит превышен на ${delay - signalBudget} мс. Измените маршрут.`;
  if (here === 'start') return 'Кабель подключён. Выберите первый узел.';
  if (here === 'end') return 'Маршрут проложен. Проверьте соединение.';
  if (delay === signalBudget) return 'Лимит исчерпан, а мы ещё не у сервера.';
  if (amplifiers.some(node => node.id === here)) return `Усилитель ${here} восстановил сигнал до ${maxSignal} делений.`;
  return `Узел ${here} на связи. Выберите следующий узел.`;
}

export default function SignalBoard() {
  const { state, dispatch, dialogueBusy, workVisible } = useGame();
  const [showHintIntro, setShowHintIntro] = useState(true);
  useEffect(() => {
    if (!showHintIntro || !workVisible) return;
    const timer = window.setTimeout(() => setShowHintIntro(false), 7000);
    return () => window.clearTimeout(timer);
  }, [showHintIntro, workVisible]);
  const [stage, setStage] = useState('idle');
  const route = ['start', ...state.order];
  const here = route.at(-1);
  const trace = traceSignal(route);
  const { delay, level, loss, powered } = trace;
  const error = signalError(route, trace);
  const ready = here === 'end';
  const busy = stage !== 'idle';
  const failed = !busy && ready && !!state.notice;
  const over = delay > signalBudget;
  const status = stage === 'connected' ? 'good' : !busy && (state.notice || loss || over) ? 'bad' : '';
  const strength = `Сигнал ${level} из ${maxSignal}`;

  useEffect(() => {
    if (stage === 'idle') return;
    if (!ready || state.debug) {
      setStage('idle');
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = stage === 'connected' ? 850 : reduced ? 80 : flightMs;
    const timer = window.setTimeout(() => {
      if (stage === 'request' && !error) setStage('reply');
      else if (stage === 'reply') {
        setStage('connected');
        playEffect('link');
      }
      else {
        setStage('idle');
        dispatch({ action: 'check' });
      }
    }, duration);
    return () => window.clearTimeout(timer);
  }, [stage, ready, error, state.debug, dispatch]);

  return <div className="signal-board" data-hint-intro={showHintIntro} style={{'--signal-flight': flightMs+'ms'}}>
    <div className="signal-netbar">
      <span className="signal-link"><i />LAN</span>
      <span className="signal-ip">10.73.0.30 <span>→</span> 10.73.0.53</span>
      <span className="signal-strength" data-level={level} role="meter" aria-label="Сигнал" title={strength}
        aria-valuemin={0} aria-valuemax={maxSignal} aria-valuenow={level}>
        <span>Сигнал</span>
        {Array.from({length:maxSignal}, (_,i) => <i key={i} style={{height:5 + i * 4}} className={i < level ? 'lit' : ''} />)}
      </span>
      <Button action="signal-hint" className="signal-bulb" data-intro={showHintIntro}
        aria-label="Спросить агента Дайл" aria-describedby={showHintIntro ? 'signal-hint-intro' : undefined}
        disabled={busy || dialogueBusy} onClickCapture={() => setShowHintIntro(false)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17c0-3.8-3.7-4.1-3.7-8.5a6.7 6.7 0 1 1 13.4 0c0 4.4-3.7 4.7-3.7 8.5zM9.5 20h5M11 22.5h2M12 17v-6l-2.2-2m2.2 2 2.2-2"/></svg>
        {showHintIntro
          ? <span id="signal-hint-intro">{dialogueBusy ? 'После переговоров здесь можно попросить подсказку.' : 'Нужна подсказка? Нажмите на лампочку.'}</span>
          : <span aria-hidden="true">Спросить агента Дайл</span>}
      </Button>
    </div>
    <SignalMap route={route} stage={stage} failed={failed} trace={trace} />
    <div className="signal-bottom">
      <div className="signal-metrics">
        <div className={'signal-lag' + (over ? ' over' : '')}>
          <span>Цель — ровно {signalBudget} мс</span><strong>{delay} / {signalBudget} мс</strong>
          <span className="signal-meter" aria-hidden="true">
            {Array.from({length:signalBudget}, (_,i) => <i key={i} className={i < delay ? 'used' : ''} />)}
          </span>
        </div>
        <div className="signal-checks">Усилители
          <span>{amplifiers.map(({id,label}, i) => (
            <span key={id}>{i > 0 && ', '}<b title={powered.has(id) ? label + ' сработал' : label} className={powered.has(id) ? 'met' : ''}>{id}</b></span>
          ))}</span>
        </div>
      </div>
      <div className={'signal-state '+status} role="status">{readout(stage, here, delay, state.notice || loss)}</div>
      <div className="signal-actions">
        <Button action="unroute" className="signal-back" disabled={busy || !state.order.length} aria-label="Шаг назад" title="Шаг назад">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5-6 6 6 6M4 11h10a6 6 0 0 1 6 6v2"/></svg><span>Назад</span>
        </Button>
        <Button action="reset" disabled={busy || !state.order.length} aria-label="Сбросить маршрут" title="Сбросить маршрут">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4 10a8.6 8.6 0 1 1 1 7"/></svg>
        </Button>
        <button type="button" className="signal-send" disabled={!ready || busy} onClick={() => setStage('request')}>
          {stage === 'connected' ? 'Подключено' : busy ? 'Проверка…' : 'Подключиться'}
        </button>
      </div>
    </div>
  </div>;
}
