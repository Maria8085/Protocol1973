// Иллюстрации для нижней панели. Лист и обложка двигаются по отдельности.
function Envelope() {
  return <svg className="greeting-art envelope" viewBox="0 0 72 64" aria-hidden="true">
    <defs>
      <linearGradient id="letter-gold" x2=".28" y2="1">
        <stop stopColor="#fff4d5"/><stop offset="1" stopColor="#d39a55"/>
      </linearGradient>
      <radialGradient id="letter-wax" cx=".35" cy=".2" r=".8">
        <stop stopColor="#ff8661"/><stop offset=".48" stopColor="#cf4435"/><stop offset="1" stopColor="#821626"/>
      </radialGradient>
    </defs>
    <g transform="rotate(-8 36 33)" strokeLinejoin="round">
      <path d="M7 25 33 7q3-2 6 0l26 18v30H7Z" fill="#b87835" stroke="#ffe8b7" strokeWidth="1.5"/>
      <path d="M8 26 35 9l29 17-28 19Z" fill="#8b492b"/>
      <g className="letter-insert">
        <rect x="14" y="12" width="44" height="35" rx="1.8" fill="#ffefc9" stroke="#cda16b"/>
        <path d="M20 19h25m-25 5h32m-32 5h19" stroke="#b37e52" strokeLinecap="round" strokeWidth="1.7"/>
      </g>
      <path d="M7 25 36 41 65 25v29q0 2-2 2H9q-2 0-2-2Z" fill="url(#letter-gold)" stroke="#ffdfa1"/>
      <path d="M8 55 31 37q5-4 10 0l23 18" fill="#efc587" stroke="#ba854c"/>
      <path d="M9 55 32 38m8 0 23 17H9" fill="none" stroke="#ffe7ab"/>
      <g className="letter-seal">
        <path d="M30 43l-3 13 6-3 3 4 2-13 6 12 1-5 5 1-8-13Z" fill="#92242a"/>
        <path d="M26 39q-2-9 5-10 5-5 10 0 7 0 6 8 3 6-4 9-4 6-10 2-7 0-7-9Z" fill="url(#letter-wax)" stroke="#902420"/>
        <circle cx="36.5" cy="38" r="8" fill="url(#letter-wax)" stroke="#ffac76" strokeWidth=".95"/>
        <path d="M36.5 42.6c-3-2-7.5-6-4.1-8.2q2.2-1.3 4.1 1 1.9-2.3 4.1-1 3.4 2.2-4.1 8.2" fill="#ffdda5"/>
      </g>
    </g>
  </svg>;
}

function CaseFolder() {
  return <svg className="greeting-art folder" viewBox="0 0 72 64" aria-hidden="true">
    <defs>
      <linearGradient id="folder-cover" x2=".16" y2="1">
        <stop stopColor="#ffdf91"/><stop offset=".62" stopColor="#edb65f"/><stop offset="1" stopColor="#c68439"/>
      </linearGradient>
    </defs>
    <g transform="rotate(6 36 32)" strokeLinejoin="round">
      <path d="M5 51V13q0-3 3-3h17l6 6h28q3 0 3 3v34H8q-3 0-3-2Z" fill="#cb8434" stroke="#ffcd7d" strokeWidth="1.5"/>
      <path d="M10 14h13" stroke="#7e4724" strokeWidth="1.8" strokeLinecap="round"/>
      <g className="folder-files">
        <path d="M10 23 53 6l9 32-48 12Z" stroke="#cdab75" fill="#eed3a5"/>
        <path d="M13 14h37l9 8v26H13Z" fill="#fff1d2" stroke="#d4ae71"/>
        <path d="M50 14v8h9" fill="#d2af79"/>
        <path d="M19 19h22m-22 4h27" stroke="#b29472" strokeWidth="1.45" strokeLinecap="round"/>
        <path d="M21 19v-5q0-5 4-5t4 5v8q0 3-2.5 3T24 22v-8" stroke="#676a6a" strokeWidth="1.65" fill="none"/>
      </g>
      <g className="folder-flap">
        <path d="M5 51 9 29q.5-3 3-3h52q3 0 2.5 3l-5 23q-.5 3-3 3H8q-3 0-3-4Z" fill="url(#folder-cover)" stroke="#ffdd9c" strokeWidth="1.4"/>
        <path d="M12 30h51" stroke="#fff1bc" strokeWidth="1.2"/>
        <g transform="rotate(-9 38 41)" stroke="#9e462b" fill="none">
          <rect x="22" y="34" width="28" height="14" rx="1" strokeWidth="1.6"/>
          <path d="M27 39q0-2 2-2t2 2v4q0 2-2 2t-2-2ZM34 39q0-2 2-2t2 2v4q0 2-2 2t-2-2ZM41 39l3-2v8m-2 0h4" strokeWidth="1.65"/>
        </g>
      </g>
    </g>
  </svg>;
}

export function ArchiveButton({ type, unread, selected, onClick }) {
  const letter = type === 'letter';
  return <button type="button" className={'greeting-action greeting-action--' + type}
    onClick={onClick} aria-pressed={selected} aria-controls="greeting-stage">
    {letter ? <Envelope /> : <CaseFolder />}
    {letter ? 'Расшифровка' : 'Досье'}
    {unread > 0 && <span className="greeting-unread" aria-label={'Новых записей — ' + unread}>{unread}</span>}
  </button>;
}

function SnowCrystal() {
  return <svg className="winter-crystal" viewBox="-32 -32 64 64" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {[0,60,120,180,240,300].map(angle =>
      <path key={angle} transform={'rotate(' + angle + ')'} d="M0 0V-27m-5.5 5.2L0-17l5.5-4.8M-8-16l8 6.5 8-6.5M-8.66-5L0-10l8.66 5"/>
    )}
    <circle r="3" fill="currentColor"/>
  </svg>;
}

// В автономном просмотре Маша может примерить свою озвучку локально.
export function WinterDivider({ onChoose, failed }) {
  const title = failed ? 'Не удалось прочитать запись' : 'Выбрать запись для просмотра';
  return <div className="winter-divider">
    {onChoose ? <button className="winter-choose" type="button" onClick={onChoose} title={title} aria-label={title}>
      <SnowCrystal />
    </button> : <SnowCrystal />}
    {failed && <span role="alert">{title}</span>}
  </div>;
}
