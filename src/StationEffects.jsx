import './station-effects.css';

export function SpiderCall({ portrait, connected, message, speaking }) {
  return <div className={'spider-call' + (connected ? ' live' : '')} role="group" aria-label="Видеовызов со склада">
    <img className="spider-portrait" src={portrait} alt="" />
    <div className="call-bar">
      <span><i />{connected ? 'Связь объекта' : 'Входящий вызов'}</span>
      <span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M8 5h6a2 2 0 0 1 2 2v3l5-3v10l-5-3M3 7v10a2 2 0 0 0 2 2h10" /></svg>
        Только приём
      </span>
    </div>
    {connected && <div className="call-caption">
      <div className="call-id">Паук</div>
      <p className={speaking ? 'speaking' : undefined}>{message}</p>
    </div>}
  </div>;
}

export function EmergencyLighting() {
  return <div className="emergency-lighting" aria-hidden="true">
    {/* Голубые светодиоды исходных стоек переходят в красный режим. */}
    <svg width="0" height="0">
      <filter id="rack-emergency" colorInterpolationFilters="sRGB">
        <feColorMatrix values="-.45 1.48 .14 0 0
                                .9   .04 -.17 0 0
                                .68  .02 .07 0 0
                                0    0   0   1 0" />
      </filter>
    </svg>
    <div className="emergency-room" />
  </div>;
}
