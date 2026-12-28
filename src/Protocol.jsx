import { createVoicePlayback } from './briefingAudio.js';
import { bindMediaVolume } from './volume.js';
import { useEffect, useRef, useState } from 'react';
import { SoundToggle, useGame } from './ui.jsx';
import { agentName, withCallSign } from './dialogue.js';
import story from './story-data.json';
import { FamilyPortrait } from './FamilyPortrait.jsx';
import { ArchiveButton, WinterDivider } from './GreetingButtons.jsx';
import { waveform, formatTime } from './greeting.js';
import './protocol.css';

export function Unpack({ voiceUrl }) {
  const { state, dispatch, workVisible, soundEnabled } = useGame();
  const bar = useRef(null);
  const current = useRef(null);
  const line = state.finalLine;
  const agent = state.agent;
  useEffect(() => {
    if (line >= story.final.length) return;
    const cue = { elapsed: 0, ended: false, fallback: !soundEnabled || !voiceUrl };
    current.current = cue;
    if (!cue.fallback) {
      cue.voice = createVoicePlayback(voiceUrl, played => {
        cue.ended = played;
        cue.fallback = !played;
      });
    }
    return () => cue.voice?.stop();
  }, [line, voiceUrl, soundEnabled]);

  useEffect(() => {
    if (line >= story.final.length) return;
    const cue = current.current;
    const sync = () => cue.voice?.setPaused(!workVisible || document.hidden);
    sync();
    if (!workVisible) return;
    document.addEventListener('visibilitychange', sync);
    const timings = story.final.map(([,text]) =>
      soundEnabled ? Math.min(6500, Math.max(2200, 900 + withCallSign(text,agent).length * 40)) : 650);
    const total = timings.reduce((sum,n) => sum+n, 0);
    const start = timings.slice(0,line).reduce((sum,n) => sum+n, 0);
    const duration = timings[line];
    const last = line === timings.length - 1;
    let previous, id;
    function frame(time) {
      if (previous != null && !document.hidden && (cue.ended || cue.fallback)) {
        cue.elapsed += Math.min(time-previous,130);
      }
      previous = time;
      const fraction = cue.ended ? 1 : cue.fallback ? Math.min(1, cue.elapsed / duration) : cue.voice.progress;
      const progress = (start + fraction * duration) / total;
      bar.current.style.setProperty('--unpacked', progress);
      bar.current.setAttribute('aria-valuenow', Math.floor(progress*100));
      const delay = last ? (soundEnabled ? 550 : 4500) : 0;
      const ready = cue.ended ? cue.elapsed >= (last ? delay : 180) : cue.fallback && cue.elapsed >= duration + delay;
      if (ready && !document.hidden) {
        dispatch({ action:'dialog' });
        return;
      }
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [line, agent, dispatch, workVisible, soundEnabled, voiceUrl]);

  if (line >= story.final.length) return <button type="button" className="primary" data-action="open-attachment"
    onClick={() => dispatch({ action: 'open-attachment' })}>Открыть вложение</button>;

  return <div className="protocol-meter" ref={bar} role="progressbar"
    aria-label="Распаковка протокола 1973" aria-valuemin="0" aria-valuemax="100">
    <i />
  </div>;
}

// Одна личная запись. После её добавления Vite подключит файл и в сборке.
const [voice] = Object.values(import.meta.glob('../art/audio/greeting.{wav,mp3,m4a,ogg,webm}', {
  eager: true, query: '?url', import: 'default'
}));

// Переключение фотографий не трогает плеер. Досье с видеовложением ставит его на паузу.
function useMessage(recording, blocked, soundEnabled) {
  const audio = useRef(null);
  useEffect(() => bindMediaVolume(audio.current), [recording]);
  const autoPlay = useRef(Boolean(voice) && soundEnabled);
  const [failedSource, setFailedSource] = useState(null);
  const failed = Boolean(recording && failedSource === recording);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [wave, setWave] = useState(null);
  const [playing, setPlaying] = useState(false);
  const ended = duration > 0 && time >= duration;

  useEffect(() => {
    if (!recording || !window.OfflineAudioContext) return;
    const controller = new AbortController();
    fetch(recording, { signal: controller.signal })
      .then(response => response.arrayBuffer())
      .then(bytes => new OfflineAudioContext(1, 1, 16000).decodeAudioData(bytes))
      .then(buffer => {
        if (!controller.signal.aborted) {
          setWave(waveform(buffer.getChannelData(0)));
          setDuration(old => old || buffer.duration);
        }
      })
      .catch(() => {}); // Обычная шкала остаётся доступной без декодирования волны.
    return () => controller.abort();
  }, [recording]);

  useEffect(() => {
    if (blocked) audio.current?.pause();
  }, [blocked]);

  useEffect(() => {
    const onVisibility = () => { if (document.hidden) audio.current?.pause(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  function seek(value) {
    const next = Math.max(0, Math.min(duration, value));
    if (next === duration) audio.current.pause();
    audio.current.currentTime = next;
    setTime(next);
  }

  function toggle() {
    if (playing) return audio.current.pause();
    if (ended) seek(0);
    audio.current.play().catch(() => setPlaying(false));
  }

  const media = recording && <audio ref={audio} src={recording} preload="auto" muted={!soundEnabled}
    onLoadedMetadata={({ currentTarget: player }) => {
      if (Number.isFinite(player.duration)) setDuration(player.duration);
      if (autoPlay.current && soundEnabled && !blocked && !document.hidden) player.play().catch(() => {});
      autoPlay.current = false;
    }}
    onDurationChange={({ currentTarget: player }) => {
      if (Number.isFinite(player.duration)) setDuration(player.duration);
    }}
    onTimeUpdate={({ currentTarget: player }) => setTime(player.currentTime)}
    onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
    onEnded={() => { setTime(duration); setPlaying(false); }}
    onError={() => { setFailedSource(recording); setPlaying(false); }}
  />;
  return { media, failed, time, duration, playing, ended, toggle, seek, wave };
}

function SkipIcon({ back }) {
  return <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M17 3l4 4-4 4M20.5 7A10.4 10.4 0 1 0 24 13" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" transform={back ? 'translate(28 0) scale(-1 1)' : undefined}/>
    <text x="14" y="19" textAnchor="middle" fill="currentColor" fontFamily="system-ui" fontWeight="600" fontSize="10">10</text>
  </svg>;
}

function Transport({ player, onToggle }) {
  const { time, duration, playing, ended, seek } = player;
  const title = playing ? 'Пауза' : ended ? 'Повторить поздравление' : time > 0 ? 'Продолжить' : 'Запустить поздравление';
  const position = duration ? 100 * time / duration : 0;
  return <section className="greeting-player" aria-label="Управление поздравлением">
    <div className="greeting-progress">
      <span>{formatTime(time)}</span>
      <div className="greeting-track" style={{ '--progress': position + '%' }}>
        {player.wave && <svg viewBox="0 0 420 30" preserveAspectRatio="none" fill="none"
          strokeWidth="2.7" strokeLinecap="round" aria-hidden="true">
          <path d={player.wave} stroke="#7d8c9f" />
          <path d={player.wave} stroke="var(--warm)" style={{clipPath:'inset(0 calc(100% - var(--progress)) 0 0)'}} />
        </svg>}
        <input type="range" min="0" max={duration} step="any" value={time} aria-label="Перемотка поздравления"
          aria-valuetext={formatTime(time) + ' из ' + formatTime(duration)}
          disabled={!duration}
          onChange={event => seek(Number(event.target.value))}
          onKeyDown={event => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              seek(time + (event.key === 'ArrowRight' ? 1 : -1));
            }
          }} />
      </div>
      <span>{formatTime(duration)}</span>
    </div>
    <div className="greeting-controls">
      <button type="button" onClick={() => seek(time - 10)} disabled={!time}
        title="Назад на 10 секунд" aria-label="Назад на 10 секунд"><SkipIcon back /></button>
      <button type="button" className="greeting-play" onClick={onToggle} disabled={!duration}
        title={title} aria-label={title}>
        <svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {playing ? <path d="M5 4h5v16H5zM14 4h5v16h-5z"/>
            : ended ? <path d="M4 10a8.5 8.5 0 1 1 1.5 7M4 4v6h6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>
            : <path d="M6 3.8Q6 2 7.6 3l13 8Q22 12 20.6 13l-13 8Q6 22 6 20z"/>}
        </svg>
      </button>
      <button type="button" onClick={() => seek(time + 10)} disabled={ended || !duration}
        title="Вперёд на 10 секунд" aria-label="Вперёд на 10 секунд"><SkipIcon /></button>
      <SoundToggle className="greeting-volume" />
    </div>
  </section>;
}

function GreetingText() {
  const [title, ...paragraphs] = story.greeting;
  return <section className="greeting-paper" tabIndex={0} aria-label="Текст поздравления">
    <h1>{title}</h1>
    {paragraphs.map((text,i) => <p key={i}>{text}</p>)}
  </section>;
}

export function Birthday({ children, previewRecording, chooseRecording }) {
  const { state, soundEnabled, setSoundEnabled } = useGame();
  const [panel, setPanel] = useState(null);
  const [secret, setSecret] = useState(false);
  const close = useRef(null);
  const opener = useRef(null);
  const recording = voice || previewRecording;
  const player = useMessage(recording, panel === 'dossier' || state.debug, soundEnabled);
  const unread = state.files - state.readFiles.size;

  function switchPanel(next, event) {
    opener.current = event.currentTarget;
    setPanel(panel === next ? null : next);
  }

  useEffect(() => {
    if (panel) close.current.focus({ preventScroll: true });
    else opener.current?.focus({ preventScroll: true });
  }, [panel]);

  return <article className="birthday-letter" aria-label="Поздравление от Маши"
    onKeyDown={event => {
      if (event.key !== 'Escape' || state.debug) return;
      if (panel) setPanel(null);
      else setSecret(false);
    }}>
    {player.media}
    <div className="greeting-stage" id="greeting-stage">
      <div className="greeting-picture" hidden={!!panel}>
        <FamilyPortrait active={!panel && !state.debug} secret={secret} onChange={setSecret} />
        <div className="greeting-title">
          <h1>{secret ? story.greeting[0].replace(/^Папа,/, () => agentName(state.agent) + ',') : story.greeting[0]}</h1>
        </div>
      </div>
      {panel && <div className={'greeting-panel greeting-panel--' + panel}>
        <div className="greeting-return">
          <button type="button" ref={close} onClick={() => setPanel(null)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 12H4m7-7-7 7 7 7"/>
            </svg>
            К поздравлению
          </button>
        </div>
        {panel === 'letter' ? <GreetingText /> : children}
      </div>}
    </div>
    <div className="greeting-footer">
      <ArchiveButton type="letter" selected={panel === 'letter'} onClick={e => switchPanel('letter', e)} />
      {recording && !player.failed ? <Transport player={player} onToggle={() => {
        if (panel === 'dossier') {
          opener.current = null;
          setPanel(null);
        }
        if (!player.playing && !soundEnabled) setSoundEnabled(true);
        player.toggle();
      }} /> : <WinterDivider onChoose={chooseRecording} failed={player.failed} />}
      <ArchiveButton type="dossier" selected={panel === 'dossier'} unread={unread}
        onClick={e => switchPanel('dossier', e)} />
    </div>
  </article>;
}
