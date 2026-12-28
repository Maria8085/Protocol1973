import { createContext, useContext, useSyncExternalStore } from 'react';

import { getVolume, setVolume, subscribeVolume } from './volume.js';

export const GameContext = createContext(null);
export const useGame = () => useContext(GameContext);

export function SoundToggle({ className = '', playbackBlocked = false, onEnable }) {
  const { soundEnabled, setSoundEnabled } = useGame();
  const playing = soundEnabled && !playbackBlocked;
  const volume = useSyncExternalStore(subscribeVolume, getVolume);
  return <span className={`volume-control ${className}`}>
    <button type="button" className="sound-toggle" aria-label="Звук"
    aria-pressed={playing} title={playing ? 'Выключить звук' : 'Включить звук'} onClick={() => {
      if (!playing) onEnable?.();
      setSoundEnabled(!playing);
    }}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h4l7-5v16l-7-5H4z" />
      {!playing && <path d="M4 4l16 16" />}
    </svg>
  </button>
    <label className="volume-popup">
      <input type="range" min="0" max="100" step="1" value={volume} aria-label="Громкость" aria-orientation="vertical" aria-valuetext={volume + '%'} onChange={event => setVolume(event.target.valueAsNumber)} />
      <span>{volume}%</span>
    </label>
  </span>;
}

export function Button({ action, value = '', className = '', children, ...props }) {
  const { dispatch } = useGame();
  return <button type="button" className={className} data-action={action} data-value={value}
    onClick={() => dispatch({ action, value })} {...props}>{children}</button>;
}

export function Confirm({ children = 'Проверить' }) {
  return <Button action="check" className="primary">{children}</Button>;
}

export const Description = ({ children }) => <p className="body">{children}</p>;
export const Readout = ({ children }) => <div className="panel-shot">{children}</div>;

export function Select({ field, label = field, choices }) {
  const { state, dispatch } = useGame();
  return (
    <select aria-label={label} data-field={field} value={state.values[field] ?? ''}
      onChange={event => dispatch({ action: 'field', field, value: event.target.value })}>
      <option value="">Выбрать</option>
      {choices.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>
  );
}

export function Field({ field, label, choices }) {
  return <label className="formrow"><span>{label}</span><Select field={field} label={label} choices={choices} /></label>;
}
