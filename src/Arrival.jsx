import { bindMediaVolume } from './volume.js';
import { useEffect, useRef, useState } from 'react';
import { SoundToggle, useGame } from './ui.jsx';
import { arrivalDuration, arrivalLines, arrivalTimeline, bootStart } from './briefing.js';
import { agentName, withCallSign } from './dialogue.js';
import facade from '../art/scenes/facade.webp';
import corridor from '../art/scenes/corridor.webp';
import server from '../art/scenes/server.webp';
import dail from '../art/dail.webp';
import papa from '../art/papa.webp';
import audioSource from '../art/audio/arrival-scored.mp3';

const shots = import.meta.glob('../art/scenes/arrival-*.webp', { eager: true, import: 'default' });
const shot = name => shots[`../art/scenes/arrival-${name}.webp`];

const snow = Array.from({ length: 42 }, (_, index) => ({
  '--flake-x': `${(index * 37 + 13) % 103}%`,
  '--flake-size': `${1 + index % 4}px`,
  '--flake-time': `${4 + (index * 13 % 47) / 10}s`,
  '--flake-phase': `${-(index * 21 % 60) / 10}s`,
  '--flake-drift': `${(index * 17 % 90) - 25}px`,
  '--flake-opacity': .24 + (index % 5) * .11,
}));

function Facade({ children }) {
  return <div className="cutscene-facade route-picture route-picture--facade">
    <img src={facade} alt="Здание «Деловой колбасы»" />
    <span className="facility-sign" aria-hidden="true">ДЕЛОВАЯ КОЛБАСА</span>
    {children}
  </div>;
}

export function BootScreen({ steady = false }) {
  return <div className={`cutscene-boot${steady ? ' cutscene-boot--steady' : ''}`} aria-hidden="true"><i /></div>;
}

export default function Arrival() {
  const { state, dispatch, soundEnabled } = useGame();
  const [frame, setFrame] = useState('exterior');
  const [subtitle, setSubtitle] = useState(null);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const audio = useRef(null);
  useEffect(() => bindMediaVolume(audio.current), []);
  const startedAt = useRef(0);

  useEffect(() => {
    const player = audio.current;
    startedAt.current = performance.now();
    let active = true;
    const timer = (ms, action) => window.setTimeout(action, ms);
    const timers = arrivalTimeline.slice(1).map(([time, name]) => timer(time, () => setFrame(name)));
    for (const [index, [start, end, speaker, message]] of arrivalLines.entries()) {
      timers.push(timer(start, () => {
        setSubtitle([speaker, message]);
        dispatch({ action: 'arrival-line', value: index });
      }), timer(end, () => setSubtitle(null)));
    }
    timers.push(timer(arrivalDuration, () => dispatch({ action: 'game', revealLaptop: true })));
    player.play().catch(() => { if (active) setPlaybackBlocked(true); });
    return () => {
      active = false;
      player.pause();
      timers.forEach(id => window.clearTimeout(id));
    };
  }, [dispatch]);

  function resumeSound() {
    const player = audio.current;
    if (player.paused) player.currentTime = (performance.now() - startedAt.current) / 1000;
    player.play().then(() => setPlaybackBlocked(false)).catch(() => setPlaybackBlocked(true));
  }

  const alternateDail = shot('dail-ready');
  return <section className="cutscene" aria-label="Прибытие на объект"
    style={{ '--arrival-boot-duration': `${arrivalDuration - bootStart}ms` }}>
    <audio ref={audio} muted={!soundEnabled} src={audioSource} preload="auto" />
    <div key={frame} className={`cutscene-shot cutscene-shot--${frame}`}>
      {frame === 'exterior' && <Facade>
        {shot('car') && <div className="cutscene-drive" aria-hidden="true">
          <div className="cutscene-headlight-beams" />
          <img className="cutscene-car" src={shot('car')} alt="" />
          <div className="cutscene-headlight-lamps"><i /><i /></div>
        </div>}
        <div className="cutscene-snow" aria-hidden="true">{snow.map((style, index) => <i key={index} style={style} />)}</div>
      </Facade>}
      {frame === 'approach' && <>
        <Facade />
        <div className="cutscene-agent cutscene-approach-papa"><img className="agent-idle" src={papa} alt="Папа со станцией" /></div>
        <div className="cutscene-agent cutscene-approach-dail">
          <div className="agent-idle cutscene-dail-gesture" role="img" aria-label="Дайл с ящиком для инструментов касается очков">
            {alternateDail && <img className="dail-hover-pose" src={alternateDail} alt="" />}
            <img className={alternateDail ? 'dail-touch-pose' : ''} src={dail} alt="" />
            <i aria-hidden="true" />
          </div>
        </div>
      </>}
      {frame === 'corridor' && <>
        <img className="cutscene-bg" src={corridor} alt="Дверь серверной и лестница в подвал" />
        <div className="cutscene-agent cutscene-corridor-papa"><img className="agent-idle" src={papa} alt="Папа идёт в серверную" /></div>
        <div className="cutscene-agent cutscene-corridor-dail"><img className="agent-idle" src={alternateDail || dail} alt="Дайл спускается в хранилище" /></div>
      </>}
      {frame === 'workbench' && <img className="cutscene-bg" src={shot('station-closed') || server} alt="Закрытая рабочая станция на столе" />}
      {frame === 'open' && <img className="cutscene-bg" src={shot('console') || server} alt="Кабель подключают к открытой станции" />}
      {frame === 'screen' && <BootScreen />}
    </div>
    {subtitle && <div className={frame === 'approach' ? 'cutscene-subtitle cutscene-subtitle--approach' : 'cutscene-subtitle'}><strong>{agentName(subtitle[0])}</strong><span>{state.agent ? withCallSign(subtitle[1], state.agent) : subtitle[1].replace(' {позывной}', '')}</span></div>}
    <div className="cutscene-controls">
      <SoundToggle playbackBlocked={playbackBlocked} onEnable={resumeSound} />
      <button type="button" onClick={() => dispatch({ action: 'game' })}>Пропустить</button>
    </div>
  </section>;
}
