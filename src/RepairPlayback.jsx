import { playEffect } from './missionSounds.js';
import { useEffect, useRef, useState } from 'react';
import { Button, useGame } from './ui.jsx';
import DailHint from './DailHint.jsx';
import RepairScene from './RepairScene.jsx';
import { duration, evidenceTime, repairFrame, speed, timecode } from './repair.js';
import './repair.css';

function ControlIcon({ ended, playing }) {
  return <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    {ended ? <path d="M4 10a8.5 8.5 0 1 1 1.5 7M4 4v6h6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      : playing ? <path d="M5 4h5v16H5zM14 4h5v16h-5z"/> : <path d="M6 3l15 9-15 9Z"/>}
  </svg>;
}

export default function RepairPlayback({ evidence = false, onReturn }) {
  const { workVisible, state } = useGame();
  // В девятом файле запись открывается на кадре с рукавом в 00:03.
  const [seconds, setSeconds] = useState(evidence ? evidenceTime : 0);
  const [paused, setPaused] = useState(() => evidence || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [watched, setWatched] = useState(false);
  const ended = seconds >= duration;
  const playing = (evidence ? !state.debug : workVisible) && !paused && !ended;

  useEffect(() => {
    if (ended) setWatched(true);
    if (!playing) return;
    let id, last;
    function tick(now) {
      if (last == null) last = now;
      // A slow frame or background tab should never skip the repair.
      if (now-last >= 1000/30) {
        const delta = Math.min(now-last,100)/1000;
        last = now;
        setSeconds(t => Math.min(duration,t+delta));
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, ended]);

  function toggle() {
    if (ended) setSeconds(0);
    setPaused(playing);
  }
  const { day, clock } = timecode(seconds);
  const frame = repairFrame(seconds);
  const wasRunning = useRef(frame.running);
  useEffect(() => {
    if (playing && frame.running && !wasRunning.current) playEffect('on');
    wasRunning.current = frame.running;
  }, [frame.running, playing]);
  const control = ended ? 'Посмотреть ещё раз' : playing ? 'Пауза' : 'Воспроизвести запись';
  return <section className="ar-panel repair-view" aria-label="Запись камеры у стенда">
    <div className="ar-top">
      <b>Дело № 074</b><span>Архив · ускорено в {speed} раз</span>
      {!evidence && !onReturn && <DailHint value={watched || ended ? 'watched' : 'watching'} />}
    </div>
    <div className="repair-screen" role="img" aria-label={'Камера над стендом. '+day+' '+clock+'. '+frame.caption}>
      <RepairScene frame={frame} />
      <div className="repair-hud" aria-hidden="true">
        <b>КАМ 04</b><span>{day}  {clock}</span>
      </div>
      {seconds>=4 && seconds<4.13 && <div className="repair-cut"/>}
    </div>
    <div className="repair-controls">
      <button type="button" onClick={toggle} aria-label={control} title={control}>
        <ControlIcon ended={ended} playing={playing} />
      </button>
      <input type="range" min="0" max={duration} step=".05" value={seconds}
        aria-label="Перемотка записи камеры" aria-valuetext={day+' '+clock}
        style={{'--played': seconds/duration*100+'%'}}
        onChange={event => {
          setPaused(true);
          setSeconds(Number(event.target.value));
        }} />
      <span>{ended ? 'Конец' : paused ? 'Пауза' : 'Просмотр'}</span>
    </div>
    <div className="ar-footer">
      <span role="status">{frame.caption}</span>
      {onReturn && <button type="button" onClick={onReturn}>Вернуться к отчёту</button>}
      {!evidence && !onReturn && <div><Button action="open-report" disabled={!watched && !ended}>К отчёту</Button>{!watched && !ended && <small style={{ display: 'block' }}>Отчёт откроется после последнего кадра</small>}</div>}
    </div>
  </section>;
}
