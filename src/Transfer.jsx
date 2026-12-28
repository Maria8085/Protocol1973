import { useId } from 'react';
import { Button, useGame } from './ui.jsx';
import DailHint from './DailHint.jsx';
import { holding, interruption, reader, reconnected, retrying, sockets, tuning } from './transfer.js';
import { withCallSign } from './dialogue.js';
import serverImage from '../art/scenes/server.webp';
import paradoxImage from '../art/paradox.webp';
import spiderImage from '../art/spider.webp';
import dailImage from '../art/dail.webp';
import './transfer.css';

const metal = {
  casing: ['#9ca8a9', '#485463', '#263340', '#554d40', '#151e26'],
  edge: ['#d3d9ce', '#384550', '#10191d', '#637484', '#242e36', '#a88d60'],
  rim: ['#191e23', '#cb8741', '#fff1ab', '#976431', '#382414'],
  glove: ['#8792a0', '#384652', '#212c38', '#121a21', '#313237'],
  display: ['#163d42', '#03252c', '#071923'],
};

function Reader({ ready }) {
  const key = useId().replace(/[^a-zA-Z0-9_-]/g, '') + '-reader-';
  const paint = name => 'url(#' + key + name + ')';
  const led = ready ? '#59ffab' : '#ffba50';
  return <svg className="tr-reader" viewBox="0 0 500 224" preserveAspectRatio="xMidYMax meet"
    role="img" aria-label={`Считыватель. Гнездо ${reader.socket}, частота ${reader.frequency} кГц. Кнопка нажата. Индикатор ${ready ? 'зелёный' : 'жёлтый'}.`}>
    <defs>
      {Object.entries(metal).map(([name, colors]) =>
        <linearGradient id={key + name} key={name} x2={name === 'glove' ? '.3' : '.67'} y2="1">
          {colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />)}
        </linearGradient>)}
      <radialGradient id={key + 'aura'}>
        <stop stopColor={led} stopOpacity=".95" /><stop offset="1" stopColor={led} stopOpacity="0" />
      </radialGradient>
      <pattern id={key + 'vents'} width="8" height="9" patternUnits="userSpaceOnUse">
        <path d="M1 0V9" stroke="#010709" strokeWidth="5" /><path d="M4 0V9" stroke="#b6ae93" />
      </pattern>
      <g id={key + 'bolt'}>
        <circle cy="1" r="5" fill="#060c11" stroke="#75848a" />
        <circle r="3.9" fill={paint('edge')} />
        <path d="m-2 2 4-4" stroke="#0a1520" strokeWidth="1.8" />
      </g>
    </defs>
    <ellipse cx="249" cy="205" rx="226" ry="17" fill="#040a11" opacity=".8" />
    {/* Кабели исчезают за корпусом, а рука остаётся перед считывателем. */}
    <path d="M94 42C99-6 44 29-19-11M423 69C438 15 491 35 538-6" fill="none" stroke="#040a10" strokeWidth="14" />
    <path d="M94 39C99-9 44 26-19-14M423 66C438 12 491 32 538-9" fill="none" stroke="#3b505f" strokeWidth="3" />
    <rect x="83" y="12" width="22" height="26" rx="5" fill={paint('edge')} stroke="#060d12" strokeWidth="3" />
    <path d="M85 17H103M85 22H103" stroke="#05111a" strokeWidth="3" />
    <path d="M57 45 74 25H417L434 42 451 174V199L438 210H52L39 197V172Z" fill="#10191f" stroke="#020507" strokeWidth="4" />
    <path d="M58 44 74 25H417L434 42 450 175 437 190H53L40 175Z" fill={paint('casing')} stroke={paint('edge')} strokeWidth="4" />
    <path d="M45 171 62 44 75 29H416M63 40H426" fill="none" stroke="#deded4" opacity=".7" />
    <path d="M48 174 58 184H436L444 175M52 194H438" fill="none" stroke="#9eaaac" opacity=".5" />
    <rect x="69" y="196" width="132" height="8" fill={paint('vents')} />
    {[ [72,43], [417,43], [58,171], [433,171], [216,43], [216,171] ].map(([x,y]) =>
      <use key={x+'-'+y} href={'#'+key+'bolt'} x={x} y={y} />)}
    <path d="M85 68 111 42H193L204 53V153L183 174H91L76 159Z" fill="#070e14" stroke={paint('edge')} strokeWidth="5" />
    <image className="tr-cartridge" href={paradoxImage} x="47" y="32" width="186" height="141" />
    <path d="M73 151H93L108 169H174L192 151H207V171L196 181H84L73 170Z" fill={paint('casing')} stroke="#050a10" strokeWidth="2" />
    <path d="M76 153H92L106 170H175L192 153H204" fill="none" stroke="#c2c8bc" strokeWidth="2" />
    <path d="M110 175H172" stroke={led} strokeWidth="3" />
    <g fontFamily="Consolas,monospace" textAnchor="middle">
      <rect x="228" y="41" width="180" height="78" rx="5" fill="#080d12" stroke={paint('edge')} strokeWidth="4" />
      <rect x="233" y="46" width="170" height="68" rx="3" fill={paint('display')} />
      <path d="M233 46H403L274 79H233Z" fill="#bceed8" opacity=".055" />
      <path d="M300 52V107" stroke="#4d7b87" />
      <g fontSize="14.5" fontWeight="bold" fill="#bee6eb">
        <text x="267" y="66">ГНЕЗДО</text><text x="351" y="66">ЧАСТОТА</text>
      </g>
      <g fontSize="37" fontWeight="bold" fill="#8effed" className="tr-digits">
        <text x="266" y="103">{reader.socket}</text>
        <text x="352" y="103">{reader.frequency}<tspan fontSize="15"> кГц</tspan></text>
      </g>
    </g>
    <g transform="translate(250 151)">
      <circle r="18" fill="#071013" stroke={paint('edge')} strokeWidth="4" />
      <circle r="13" fill={led} />
      <circle className="tr-halo" r="36" fill={paint('aura')} />
      <ellipse cx="-3" cy="-5" rx="7" ry="4" fill="white" opacity=".85" />
    </g>
    {[0,1,2,3].map(i => <rect key={i} className="tr-meter" style={{animationDelay:i * .14+'s'}}
      x={279+i*9} y={156-i*5} width="6" height={10+i*5} rx="1" fill={led} stroke="#0a121a" />)}
    <g transform="translate(357 155)">
      <ellipse cy="3" rx="36" ry="29" fill="#05090e" stroke={paint('edge')} strokeWidth="3" />
      <ellipse rx="31" ry="25" fill="#121921" stroke={paint('rim')} strokeWidth="5" />
      <ellipse rx="26" ry="20" fill="#142932" stroke={led} strokeWidth="3" />
      <path d="M-21-4Q-14-20 9-14" stroke="#cfe8e6" fill="none" strokeWidth="2" />
    </g>
    <g className="tr-glove" stroke="#080f18" strokeLinejoin="round" strokeWidth="2.4">
      <path d="M352 151Q368 140 395 153L490 203 500 239H420Z" fill="#050b13" opacity=".75" />
      <path d="M428 239Q407 215 396 197L367 174Q342 165 347 149Q352 134 373 142L406 157 470 181Q490 194 510 226L508 245Z" fill={paint('glove')} />
      <path d="M409 159Q422 142 440 150L477 168Q502 181 522 215L488 216Q464 190 424 184Z" fill={paint('glove')} />
      <path d="M384 147Q373 151 370 171M409 158Q391 164 390 191M448 154Q434 158 432 185M472 166Q456 172 456 193" fill="none" />
      <path d="M349 151Q354 136 374 144M382 153L401 161M417 156Q424 145 442 153" fill="none" stroke="#9bafa9" strokeWidth="1.7" />
      <path d="M355 166 383 180 413 208 466 231M408 168 453 185" stroke="#84929f" strokeWidth="1.2" fill="none" strokeDasharray="4 3" />
      <path d="M348 153Q347 161 355 166" stroke={led} opacity=".7" fill="none" />
    </g>
  </svg>;
}

function Camera({ ready }) {
  return <>
    <div className="tr-feed">
      <span><i />Прямая связь</span>
      <span>Агент Дайл
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h14v14H2zM16 10l6-4v12l-6-4" /></svg>
      </span>
      <DailHint />
    </div>
    <div className="tr-lens" style={{'--server':'url('+serverImage+')'}}>
      <div className="tr-frame"><Reader ready={ready} /></div>
    </div>
  </>;
}

function Tuner() {
  const { state: { values, notice }, dispatch } = useGame();
  const hz = values.frequency ?? tuning.initial;
  const adjust = (delta, label) => <Button action="transfer-frequency" value={String(hz + delta)}
    disabled={hz + delta < tuning.min || hz + delta > tuning.max} aria-label={label}>{delta < 0 ? '−' : '+'}</Button>;
  return <>
    <div className="tr-tuner">
      <div role="group" aria-label="Гнездо приёмника">
        <b>Гнездо</b>
        <div className="tr-sockets">{sockets.map(id =>
          <Button key={id} action="transfer-socket" value={id} aria-pressed={id === values.socket}>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="14" fill="#061321" stroke="currentColor" strokeWidth="2" />
              <path d="M13 3h6v4h-6z" fill="currentColor" />
              <path d="M11 14h.1M21 14h.1M16 22h.1" stroke="#fdd897" strokeWidth="4.3" strokeLinecap="round" />
            </svg>{id}
          </Button>
        )}</div>
      </div>
      <div role="group" aria-label="Частота приёмника">
        <b>Частота</b>
        <div className="tr-frequency">
          {adjust(-1, 'Уменьшить частоту')}
          <output>{hz} <small>кГц</small></output>
          {adjust(1, 'Увеличить частоту')}
        </div>
        <input type="range" min={tuning.min} max={tuning.max} value={hz} aria-label="Частота в кГц"
          onChange={event => dispatch({ action:'transfer-frequency', value:event.target.value })} />
      </div>
    </div>
    <div className="tr-help" role="status" data-error={!!notice}>
      {notice || (values.socket ? 'Настройте частоту по дисплею считывателя.' : 'Выберите гнездо и частоту, как на дисплее считывателя.')}
    </div>
  </>;
}

function Response({ held }) {
  const { state } = useGame();
  const dail = held || retrying(state);
  const message = held ? holding : dail ? withCallSign(reconnected, state.agent) : interruption;
  return <div key={String(held)} className="tr-response">
    <div className="tr-message" data-enemy={!dail}>
      <span className="entry-avatar"><img src={dail ? dailImage : spiderImage} alt="" /></span>
      <div><b>{dail ? 'Агент Дайл · Инкогнито' : 'Паук · Связь объекта'}</b>
        <div>{message}</div>
      </div>
    </div>
    {!held && <span className="tr-answer">Ответ агенту Дайл · Инкогнито</span>}
    <div className="tr-decide">
      {held ? <Button action="check">Подтвердить связь</Button> : <>
        <Button action="transfer-cancel">Отпускайте кнопку</Button>
        <Button action="transfer-hold">Держите кнопку!</Button>
      </>}
    </div>
  </div>;
}

export default function Transfer() {
  const { state: { phase, notice } } = useGame();
  return <section className="tr-panel" data-ready={phase > 0} aria-label="Связь со считывателем">
    <Camera ready={phase > 0} />
    <div className="tr-station" role="status">
      <span>Станция</span>
      <strong><i />{phase ? 'Сигнал считывателя' : 'Ожидание сигнала'}</strong>
    </div>
    {!phase ? <Tuner /> : <Response held={phase === 2} />}
    {!!phase && notice && <div role="status" className="tr-help" data-error="true">{notice}</div>}
  </section>;
}
