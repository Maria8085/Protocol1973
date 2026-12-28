import { useMissionSounds } from './missionSounds.js';
import { useScore } from './score.js';
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import story from './story-data.json';
import DailHint from './DailHint.jsx';
import RepairPlayback from './RepairPlayback.jsx';
import { advance, dossierReminder, dossierStatus, initialState } from './engine.js';
import { agentName, speakerName, withCallSign } from './dialogue.js';
import { checkpoints } from './scenario.js';
import { Button, Description, GameContext, SoundToggle, useGame } from './ui.jsx';
import { Puzzle } from './Puzzles.jsx';
import './paradox.css';
import { Unpack, Birthday } from './Protocol.jsx';
import { EmergencyLighting, SpiderCall } from './StationEffects.jsx';
import Splash, { MissionTitle } from './Splash.jsx';
import Arrival, { BootScreen } from './Arrival.jsx';
import { opening, choices, assignment, recordingStart } from './briefing.js';
import { briefingCues, playBriefingVoice } from './briefingAudio.js';
import { enableInterfaceSounds, playKey, playPaper, setInterfaceSoundsEnabled } from './interfaceSounds.js';
import paradoxImage from '../art/paradox.webp';
import systemImage from '../art/system.webp';
import homaImage from '../art/homa.webp';
import dailImage from '../art/dail.webp';
import papaImage from '../art/papa.webp';
import spiderImage from '../art/spider.webp';
import roomImage from '../art/scenes/room.webp';
import briefingBoard from '../art/scenes/board.webp';
import facadeImage from '../art/scenes/facade.webp';
import serverImage from '../art/scenes/server.webp';
import vaultImage from '../art/scenes/vault.webp';
import evidenceImage from '../art/scenes/evidence.webp';

const debugEnabled = false;
const reducer = (state, event) => advance(state, event, story);

const organization = 'УПРАВЛЕНИЕ «ЛОКАЛХОСТ»';
const portraits = { Хома: homaImage, Дайл: dailImage, Паук: spiderImage, Система: systemImage };

function Header({ typed, typing = false, recording = false, dossier, dossierOpen = false, onDossier }) {
  const { state } = useGame();
  const department = state.screen === 'unpack' && state.log.at(-1)?.channel === 'Общий канал' ? 'ОБЩИЙ КАНАЛ' : departmentLabel(state.agent);
  const organizationTyping = typing && typed < organization.length;
  const departmentTyping = typing && !organizationTyping;
  const showDebug = debugEnabled && !typing;
  const folderLabel = dossier?.unread ? `Досье Объекта 001. Новых записей — ${dossier.unread}` : 'Досье Объекта 001';
  return <>
    <header className={showDebug ? 'agency-header agency-header--debug' : 'agency-header'}>
      <strong>{typed === undefined ? organization : organization.slice(0, typed)}
        {organizationTyping && <span className="agency-cursor" aria-hidden="true">_</span>}
      </strong>
      <div className="header-controls">
        {dossier?.visible && <button type="button" className="dossier-toggle" data-unread={dossier.unread > 0}
          aria-label={folderLabel} title={folderLabel} aria-pressed={dossierOpen} onClick={onDossier}>
          <span className="dossier-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
              <path d="M2 18V5a1 1 0 0 1 1-1h6l3 3h8a1 1 0 0 1 1 1v3M2 18l2.5-7H23l-2.7 8H3a1 1 0 0 1-1-1Z" />
            </svg>
            <strong>Досье</strong>
            {dossier.unread > 0 && <span className="dossier-count">{dossier.unread}</span>}
          </span>
        </button>}
        <span className="agency-sound-slot">{!typing && <SoundToggle className="agency-sound-toggle" />}</span>
        <span className="agency-department">
          <span className="agency-department-width" aria-hidden="true">{department}</span>
          <span>{typed === undefined ? department : [...department].slice(0, Math.max(0, typed - organization.length)).join('')}
            {departmentTyping && <span className="agency-cursor" aria-hidden="true">_</span>}
          </span>
        </span>
      </div>
      {recording && <span className="briefing-recording"><i aria-hidden="true" />Запись идёт</span>}
    </header>
    {showDebug && <DebugDock />}
  </>;
}

function DebugDock() {
  const { state } = useGame();
  return createPortal(
      <div className="debug-dock">
        <Button action="debug" className="debug-toggle" aria-expanded={state.debug}
          aria-controls={state.debug ? 'debug-panel' : undefined}>Отладка</Button>
        {state.debug && <section className="debug-panel" id="debug-panel">
          <h2>Переход к сцене</h2>
          <Description>Игра загрузит выбранную сцену и откроет нужные к этому моменту файлы досье.</Description>
          <div className="debug-select">{checkpoints.map(([id,label]) => <Button key={id} action="jump" value={id}>{label}</Button>)}</div>
        </section>}
      </div>,
      document.body
    );
}

function departmentLabel(agent) {
  return 'Управление Инкогнито' + (agent ? ' / ' + agentName(agent) : '');
}

function SignIn({ onSignIn, connecting }) {
  return <>
    <SoundToggle className="auth-sound-toggle" />
    <section className="intro">
      <h1>Введите позывной на эту миссию</h1>

      <form id="auth" onSubmit={event => {
        event.preventDefault();
        onSignIn(new FormData(event.currentTarget).get('agent'));
      }}>
        <input aria-label="Позывной агента" name="agent" maxLength={24} autoFocus required placeholder="Ваш позывной"
          readOnly={connecting} onChange={playKey} />
        <button className="primary" disabled={connecting}>Подтвердить</button>
      </form>
    </section>
  </>;
}

function SpokenLine({ message, direction }) {
  if (direction !== 'chuckle') return message;
  const [before, after] = message.split('… ');
  return <>{before}… <em className="novel-direction">Хома коротко усмехается.</em> {after}</>;
}

function Transcript({ entries, expanded, onExpand, readingHistory, onReadingChange, commonChannel }) {
  const logRef = useRef(null);
  const previousCount = useRef(entries.length);
  useLayoutEffect(() => {
    const appended = entries.length === previousCount.current + 1;
    previousCount.current = entries.length;
    if (!appended || expanded || readingHistory || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    logRef.current.lastElementChild?.animate(
      [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 220, easing: 'ease-out' }
    );
  }, [entries.length, expanded, readingHistory]);

  const resume = useCallback(() => {
    logRef.current.scrollTop = logRef.current.scrollHeight;
    onReadingChange(false);
  }, [onReadingChange]);
  useLayoutEffect(() => {
    if (expanded) logRef.current.scrollTop = 0;
    else resume();
  }, [expanded, resume]);
  // Подсказка, которую игрок запросил сам, сразу возвращает его к ответу.
  const followIndex = !readingHistory || entries.at(-1)?.direction === 'hint' ? entries.length : null;
  useLayoutEffect(() => {
    if (!expanded && followIndex !== null) resume();
  }, [followIndex, expanded, resume]);
  return (
    <aside className={expanded ? 'card transcript' : 'card transcript transcript--compact'}>
      <h2><button type="button" className="log-toggle" onClick={onExpand} aria-expanded={expanded}
        title={expanded ? 'Свернуть стенограмму' : 'Показать всю стенограмму'}>Стенограмма <span aria-hidden="true">{expanded ? '↙' : '↗'}</span></button></h2>
      <div className="log" ref={logRef} role="log" aria-label="Переговоры" tabIndex={0} onScroll={event => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
        if (!expanded) onReadingChange(scrollHeight - scrollTop - clientHeight > 1);
      }}>
        {entries.map(({ agent, message, channel, player, direction }, index) => {
          const callSign = agent.split(' · ')[0];
          const system = !player && callSign === 'Система';
          const portrait = !player && Object.hasOwn(portraits, callSign) ? portraits[callSign] : papaImage;
          return <article className={'entry' + (channel === 'Связь объекта' ? ' external' : '') + (direction === 'hint' ? ' entry--hint' : '')} key={index}>
            <span className={system ? 'entry-avatar entry-avatar--system' : 'entry-avatar'}>
              <img src={portrait} alt="" />
            </span>
            <div className="entry-message">
              <div className="entry-meta"><b>{speakerName({ agent, player, channel })}</b><small>{channel}</small></div>
              <p><SpokenLine message={message} direction={direction} /></p>
            </div>
          </article>;
        })}
      </div>
      {!expanded && readingHistory && <button type="button" className="log-resume" onClick={resume}>
        {commonChannel && <span>Ⅱ Пауза </span>}К новым сообщениям ↓
      </button>}
    </aside>
  );
}

function Dossier() {
  const [evidenceOpen, showEvidence] = useState(false);
  const { state, dispatch } = useGame();
  return (
      <section className="card archive" id="dossier">
        <h1>Досье Объекта 001</h1>
        <p className="dossier-source"><b>Архив технических работ · Копия для УРВВ</b>
          Имена скрыты. Заметки агента Хомы видны только в «Инкогнито».
        </p>
        {story.dossier.slice(0,state.files).map((doc, index) => (
          <details key={doc.title} onToggle={event => {
            const file = event.currentTarget;
            if (index === 8) showEvidence(file.open);
            if (!file.open) return;
            if (!state.readFiles.has(index)) dispatch({ action: 'read-file', value: index });
            requestAnimationFrame(() => {
              if (!file.open || !file.isConnected) return;
              const list = file.parentElement;
              const area = list.getBoundingClientRect();
              const box = file.getBoundingClientRect();
              if (box.bottom > area.bottom || box.top < area.top) {
                list.scrollBy({ top: box.top - area.top - 8,
                  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
              }
            });
          }}>
            <summary><span className="file-number">{String(Math.floor(index / 2) + 1).padStart(2, '0')}.{1 + index % 2}</span>{doc.title}{!state.readFiles.has(index) && <span className="dossier-new">Новая</span>}</summary>
            <Description><strong>Из материалов УРВВ</strong><br />{doc.body}</Description>
            {index === 8 && evidenceOpen && <div className="dossier-proof">
              <RepairPlayback evidence />
              <p><strong>Камера 04 · 00:03</strong> На рукаве мастера виден номер 001. Он сам заменил вентилятор и снова запустил стенд.</p>
            </div>}
            <p><strong>На полях · агент Хома.</strong> {story.homaNotes[index]}</p>
          </details>
        ))}
        {state.files === 0 && <Description>Файлы появятся после выполнения задач.</Description>}
      </section>
  );
}

function Heading({ tag, children }) {
  return <><div className="tag">{tag}<DailHint /></div><h1>{children}</h1></>;
}

const routeCards = [
  ['Объект', 'Подходим к зданию «Деловой колбасы».', facadeImage],
  ['Серверная', 'Агент с рабочей станцией занимает серверную.', serverImage],
  ['Хранилище', 'Агент Дайл спускается в подвал к сейфу.', vaultImage],
];

function RoutePicture({ index }) {
  const [label, , image] = routeCards[index];
  return <div className={`route-picture${index === 0 ? ' route-picture--facade' : ''}`}>
    <img src={image} alt={index === 0 ? 'Здание «Деловой колбасы»' : label} />
    {index === 0 && <span className="facility-sign" aria-hidden="true">ДЕЛОВАЯ КОЛБАСА</span>}
  </div>;
}

function BriefingBoard({ stage, showPlan, agent }) {
  const [selected, setSelected] = useState(0);
  const preview = useRef(null);
  const [title, caption] = routeCards[selected];
  return <>
    <div className="novel-board" onAnimationStart={event => {
      if (event.animationName === 'pin-card') playPaper();
    }}>
      {stage >= 3 && <figure className="briefing-file">
        <img src={paradoxImage} alt="Носитель с невозможным треугольником" />
        <figcaption>ПАРАДОКС <small>Происхождение неизвестно</small></figcaption>
        {stage >= 4 && <strong className="briefing-stamp">ПОХИЩЕН</strong>}
        <small className={`briefing-result${stage < 4 ? ' briefing-result--pending' : ''}`} aria-hidden={stage < 4}>
          Расшифровка без результата
        </small>
      </figure>}
      {stage >= 5 && <div className="briefing-route" role="group" aria-label="Улики, схема объекта и места работы агентов">
        <svg className="route-threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="thread-uncertain" pathLength="1" d="M15 57 Q28 31 48 23" />
          {stage >= 7 && <>
            <path pathLength="1" d="M15 57 C39 51 71 60 85 36" />
            <path className="thread-vault" pathLength="1" d="M15 57 Q31 88 74 86" />
          </>}
          {stage >= 8 && <>
            <path className="thread-control" pathLength="1" d="M85 36 Q91 72 74 86" />
            <path className="thread-uncertain thread-location" pathLength="1" d="M74 86 Q40 77 48 31" />
          </>}
        </svg>
        <small className="board-note board-note--suspect">Предполагаемая<br />причастность</small>
        {stage >= 7 && <figure className="board-floorplan">
          <div style={{ backgroundImage: `url(${evidenceImage})` }} role="img" aria-label="План двух этажей склада" />
          <figcaption>Вход · серверная · подвал</figcaption>
        </figure>}
        {routeCards.map(([label], index) => (index === 0 || stage >= 7) && (
          <div className={`route-position route-position--${index}`} style={{ '--route-delay': `${index * 230}ms` }} key={label}>
            <button type="button" className="route-card" onClick={() => {
              setSelected(index);
              preview.current.showModal();
            }}>
              <RoutePicture index={index} /><span>{label} <small aria-hidden="true">↗</small></span>
            </button>
            {stage >= 6 && index === 0 && <small className="board-note board-note--camera">Камера соседей<br />Кейс занесли внутрь</small>}
            {stage >= 8 && index === 1 && <small className="board-note board-note--control">Управление<br />выдачей</small>}
            {stage >= 8 && index !== 0 && <span className="board-agent" style={{ '--tag-delay': index === 2 ? '0ms' : '350ms' }}>
              <img src={index === 2 ? dailImage : papaImage} alt="" />
              <span title={agentName(index === 2 ? 'Дайл' : agent)}>Агент<br />{index === 2 ? 'Дайл' : agent}</span>
            </span>}
          </div>
        ))}
        {stage >= 7 && <small className="board-note board-note--location">Вероятное<br />местонахождение</small>}
      </div>}
      {showPlan && <p className="board-assignment">Установить намерения · вернуть носитель · завершить расшифровку</p>}
    </div>
    <dialog className="route-preview" ref={preview} aria-labelledby="route-title">
      <form method="dialog"><button type="submit" aria-label="Закрыть карточку">×</button></form>
      <h2 id="route-title">{title}</h2>
      {stage >= 5 && <RoutePicture index={selected} />}
      <p>{caption}</p>
    </dialog>
  </>;
}

const radioClips = import.meta.glob('../art/audio/radio/*.mp3', { eager: true, query: '?url', import: 'default' });
const voices = import.meta.glob('../art/audio/briefing/*.mp3', { eager: true, query: '?url', import: 'default' });
const { system, questions } = briefingCues({ recordingStart, opening, choices, assignment });

function Briefing() {
  const { state, dispatch, soundEnabled } = useGame();
  const [typed, setTyped] = useState(0);
  const [cue, setCue] = useState(soundEnabled ? system : system.next);
  const [leaving, setLeaving] = useState(false);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headerCharacters = [...organization, ...departmentLabel(state.agent)];
  const nextCharacter = headerCharacters[typed];
  const ready = reduced || nextCharacter === undefined;
  const line = cue?.line;
  const selected = cue?.choice;
  const audible = !leaving && (ready || cue === system) ? cue : null;

  useLayoutEffect(() => {
    if (!audible) return;
    function finish() {
      if (audible === system || audible.choice) setCue(audible.next);
    }
    if (!soundEnabled) {
      finish();
      return;
    }
    return playBriefingVoice(voices[`../art/audio/briefing/${audible.id}.mp3`], finish);
  }, [audible, soundEnabled]);

  useEffect(() => {
    if (ready) return;
    const waitingForFirstCharacter = typed === 0 || typed === organization.length;
    const timer = window.setTimeout(() => {
      if (nextCharacter.trim()) playKey();
      setTyped(count => count + 1);
    }, waitingForFirstCharacter ? 750 : 59);
    return () => window.clearTimeout(timer);
  }, [ready, typed, nextCharacter]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => dispatch({ action: 'arrival' }), reduced ? 0 : 490);
    return () => window.clearTimeout(timer);
  }, [leaving, reduced, dispatch]);

  function next() {
    if (!cue || leaving) return;
    if (cue.next === 'arrival') setLeaving(true);
    else setCue(cue.next);
  }

  function choose(id) {
    if (selected) return next();
    dispatch({ action: 'brief-choice', value: id });
    const question = questions.get(id);
    setCue(soundEnabled ? question : question.next);
  }

  const dailSpeaking = line?.[0] === 'Дайл';
  const openingIndex = cue?.stage ?? opening.length;
  return (
    <section className={`novel${leaving ? ' novel--leaving' : ''}`} aria-label="Брифинг" style={{ '--briefing-board': `url(${briefingBoard})` }}>
      <Header typed={reduced ? undefined : typed} typing={!ready} recording={ready && openingIndex >= 2} />
      {ready && <>
        <div className="novel-portraits">
          <img className={`agent-idle novel-homa${dailSpeaking || cue === system || selected ? ' novel-listening' : ''}`} src={homaImage} alt="Агент Хома" />
          <img className={`agent-idle novel-dail${dailSpeaking ? '' : ' novel-listening'}`} src={dailImage} alt="Агент Дайл" />
        </div>
        <BriefingBoard stage={openingIndex} showPlan={cue?.showPlan} agent={state.agent} />
        <div className={`novel-dialogue${dailSpeaking ? ' novel-dialogue--right' : ''}`}>
          {line ? <>
            <h1 className="novel-name">{cue === system ? line[0] : agentName(line[0])}</h1>
            <button type="button" className="novel-line" onClick={next} disabled={leaving}>
              <span><SpokenLine message={withCallSign(line[1], state.agent)} direction={line[2]} /></span><span className="novel-next">Далее <span aria-hidden="true">▾</span></span>
            </button>
          </> : <>
            <h1 className="novel-name">{agentName(state.agent)}</h1>
            <div className="novel-choices">
              {choices.filter(([id]) => selected === id || !state.asked.has(id)).map(([id, question]) =>
                <button type="button" key={id} onClick={() => choose(id)}
                  disabled={Boolean(selected) && selected !== id} aria-pressed={selected === id}
                  title={selected === id ? 'Пропустить реплику' : undefined}>
                  {withCallSign(question, state.agent)}
                </button>)}
            </div>
          </>}
        </div>
      </>}
    </section>
  );
}

function CandidateRequest() {
  const { state } = useGame();
  return (
    <article className="artifact-console">
      <header className="artifact-console__header">
        <span className="artifact-console__light" aria-hidden="true" />
        <span>Парадокс</span>
        <DailHint />
      </header>
      <div className="artifact-console__screen">
        <div>
          <p className="tag">Ожидание данных</p>
          <h1>Предоставьте досье кандидата</h1>
          <Description>Передайте десять служебных записей о навыках, выдержке и помощи коллегам. Личные пометки останутся на станции.</Description>
          <Button className="primary" action="submit-dossier" disabled={state.files !== 10}>Передать моё досье</Button>
        </div>
        <img className="artifact-console__image" src={paradoxImage} alt="Носитель с невозможным треугольником на корпусе и индикатором ожидания" />
      </div>
    </article>
  );
}

function Identity() {
  const traces = [
    ['04.2','Автор программы для табло с днями рождения.','M3 5h18v15H3zM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h1m-11 3h2m3 0h2'],
    ['02.1','Кондиционер установлен своими руками.','M2 4h20v9H2zM5 10h14m-12 6c0 3-2 2-2 4m7-4v5m5-5c0 3 2 2 2 4M17 7h1'],
    ['03.2','Когда-то хранил сломанный синтезатор.','M2 5h20v14H2zM7 5v8m5-8v8m5-8v8M7 16v3m5-3v3m5-3v3'],
  ];
  return <article className="px-file">
    <Heading tag="Досье полностью восстановлено">Объект 001</Heading>
    <div className="px-traces">
      {traces.map(([id,text,path]) => <div key={id}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
        <span><small>Файл {id}</small>{text}</span>
      </div>)}
    </div>
    <p className="px-support"><small>На полях · 05.2</small> Когда близкому человеку понадобилась помощь, Объект 001 остался на связи.</p>
    <Button action="recognize" className="primary">Подтверждаю. Это я</Button>
  </article>;
}

function Task() {
  const { state } = useGame();
  return <Puzzle step={state.step} />;
}

function Result() {
  return <article className="px-file">
    <Heading tag="Три заявки выполнены · Носитель открыт">Расшифровка завершена</Heading>
    <div className="px-traces">
      {[['9:00','Дежурный вышел на связь'],['9:10','Ночная смена ушла домой'],['9:30','Поздравление появилось на табло']].map(([time,text]) =>
        <div key={time}><b>{time}</b><span>{text}</span><i aria-hidden="true">✓</i></div>)}
    </div>
    <div className="px-component"><small>Личная почта «Инкогнито» · 30 декабря</small><strong>ПРОТОКОЛ 1973</strong></div>
    <Button action="activate" className="primary">Запустить протокол</Button>
  </article>;
}

const views = { candidate: CandidateRequest, identity: Identity, game: Task, result: Result, unpack: Unpack, birthday: Birthday };

const laptopKeys = [
  ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', '⏻'],
  ['Ё', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '−', '=', '⌫'],
  ['Tab', 'Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ', '\\'],
  ['Caps', 'Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э', '↵'],
  ['Shift', 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', '.', 'Shift'],
  ['Ctrl', 'Fn', '⊞', 'Alt', ' ', 'Alt', 'Ctrl', '←', '↑', '↓', '→'],
];

function LaptopBase() {
  return <div className="laptop-base" aria-hidden="true">
    <div className="laptop-deck">
      <div className="laptop-hinge" />
      <div className="laptop-keyboard">
        {laptopKeys.map((row, index) => <div className="laptop-key-row" key={index}>
          {row.map((key, column) => <i key={column} className={key === ' ' ? 'space-key' : undefined}>{key}</i>)}
        </div>)}
      </div>
      <div className="laptop-trackpad" />
    </div>
  </div>;
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, initialState);
  const [delivered, setDelivered] = useState(0);
  const [finishedRadio, setFinishedRadio] = useState(0);
  const previousLog = useRef({ size: 0, jump: state.jumpCount });

  useLayoutEffect(() => {
    const { size, jump } = previousLog.current;
    previousLog.current = { size: state.log.length, jump: state.jumpCount };
    if (jump !== state.jumpCount) {
      // Отладочный переход архивирует старую очередь, даже при повторе той же сцены.
      const archived = Math.min(size, state.log.length);
      setDelivered(archived);
      setFinishedRadio(archived);
      return;
    }
  }, [state.log.length, state.jumpCount]);
  const [panel, setPanel] = useState('work');
  const [readingHistory, setReadingHistory] = useState(false);
  const [authPhase, setAuthPhase] = useState('callsign');
  const [revealingLaptop, setRevealingLaptop] = useState(false);
  const [soundEnabled, setSoundPreference] = useState(true);
  useScore(state.screen);
  const transitionTimer = useRef(null);
  const laptopRef = useRef(null);
  const View = views[state.screen];
  const hasWorkstationView = Boolean(View);
  const isAuth = state.screen === 'auth';
  const measuringLaptop = isAuth || revealingLaptop;
  const workstation = !['title', 'brief', 'arrival'].includes(state.screen);
  const locationImage = isAuth ? roomImage : serverImage;
  const powerOut = state.screen === 'game' && state.step === 2;
  const commonChannel = state.screen === 'unpack';
  const visibleEntryCount = commonChannel ? state.log.length : Math.max(delivered, state.arrivedThrough);
  const latestEntry = state.log[visibleEntryCount - 1];
  const callAt = state.screen === 'game' && state.step === 1 ? state.callAt : null;
  const inCall = callAt != null && visibleEntryCount <= callAt + 1;
  const speaking = inCall && visibleEntryCount > callAt;
  const lastDirection = state.log[delivered - 1]?.direction;

  // В общем канале сменой реплик управляет шкала распаковки.
  const radioId = hasWorkstationView && !commonChannel && state.screen !== 'birthday' && delivered > state.arrivedThrough
    ? latestEntry?.radioId : null;
  const voiceUrl = latestEntry?.radioId && radioClips['../art/audio/radio/' + latestEntry.radioId + '.mp3'];
  const waitingForVoice = Boolean(radioId && finishedRadio !== delivered);

  // Индекс отличает повторные подсказки. Изменения маршрута не перезапускают звук.
  useEffect(() => {
    if (!waitingForVoice) return;
    const finish = () => setFinishedRadio(delivered);
    if (!soundEnabled) {
      finish();
      return;
    }
    return playBriefingVoice(voiceUrl, finish);
  }, [voiceUrl, delivered, waitingForVoice, soundEnabled]);

  const heardThrough = waitingForVoice ? delivered - 1 : delivered;
  const heardRef = useRef(heardThrough);
  useLayoutEffect(() => { heardRef.current = heardThrough; }, [heardThrough]);
  const dialogueBusy = heardThrough < state.log.length;
  useEffect(() => {
    if (!state.pendingAdvance || dialogueBusy || panel !== 'work' || state.debug) return;
    const timer = window.setTimeout(() => dispatch({ action: 'finish-dialogue', heardThrough }), 450);
    return () => window.clearTimeout(timer);
  }, [state.pendingAdvance, dialogueBusy, panel, state.debug, heardThrough]);
  const reminder = state.pendingAdvance ? null : dossierReminder(state);
  useEffect(() => {
    if (!reminder || waitingForVoice || panel !== 'work' || delivered !== state.log.length) return;
    const timer = window.setTimeout(() => {
      dispatch({ action: 'dossier-reminder' });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [reminder, waitingForVoice, panel, delivered, state.log.length, dispatch]);

  function setSoundEnabled(enabled) {
    setInterfaceSoundsEnabled(enabled);
    setSoundPreference(enabled);
    if (enabled) void enableInterfaceSounds();
  }

  useEffect(() => {
    if (!hasWorkstationView || commonChannel || state.screen === 'birthday') {
      setDelivered(state.log.length);
      return;
    }
    if (delivered < state.arrivedThrough) {
      setDelivered(state.arrivedThrough);
      return;
    }
    if (waitingForVoice || revealingLaptop || panel === 'dossier' || (inCall && panel !== 'work') || delivered >= state.log.length) return;
    const pause = !soundEnabled ? 650 : radioId ? 180 : speaking ? 8500 : lastDirection === 'spider-power' ? 2300 : 900;
    const timer = window.setTimeout(() => {
      setDelivered(delivered + 1);
    }, pause);
    return () => window.clearTimeout(timer);
  }, [delivered, state.log.length, state.arrivedThrough, hasWorkstationView, panel, inCall, speaking, lastDirection, commonChannel, state.screen, waitingForVoice, radioId, soundEnabled, revealingLaptop]);

  useEffect(() => () => window.clearTimeout(transitionTimer.current), []);

  useLayoutEffect(() => {
    if (!measuringLaptop) return;
    const laptop = laptopRef.current;
    const screen = laptop.querySelector('.laptop-screen');
    function measure() {
      const zoom = Math.max(window.innerWidth / screen.clientWidth, window.innerHeight / screen.clientHeight) * 1.07;
      laptop.style.setProperty('--camera-zoom', zoom);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(screen);
    return () => observer.disconnect();
  }, [measuringLaptop]);

  const afterMotion = useCallback((duration, action) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    transitionTimer.current = window.setTimeout(action, reduced ? 0 : duration);
  }, []);

  const handleAction = useCallback(event => {
    if (event.action === 'start') {
      setAuthPhase('pull-back');
      afterMotion(1130, () => setAuthPhase('callsign'));
    }
    if (event.action === 'jump') {
      window.clearTimeout(transitionTimer.current);
      setAuthPhase('callsign');
      setRevealingLaptop(false);
      setPanel('work');
    }
    if (event.revealLaptop && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRevealingLaptop(true);
      afterMotion(1460, () => setRevealingLaptop(false));
    }
    dispatch({ ...event, heardThrough: heardRef.current });
  }, [afterMotion]);

  function connect(value) {
    if (!value?.trim() || authPhase !== 'callsign') return;
    setAuthPhase('push-in');
    afterMotion(720, () => {
      setAuthPhase('interference');
      afterMotion(350, () => {
        setAuthPhase('callsign');
        dispatch({ action: 'signIn', value });
      });
    });
  }

  const shownPanel = !workstation && panel === 'dossier' ? 'work' : panel;
  const dossier = dossierStatus(state, visibleEntryCount);
  const hostileMessage = state.screen === 'game' && !inCall && latestEntry?.channel === 'Связь объекта' &&
    latestEntry.direction !== 'spider-call';
  const interferenceKey = speaking && shownPanel === 'work' ? 'call-' + callAt : hostileMessage ? visibleEntryCount : null;
  useMissionSounds(state, soundEnabled, interferenceKey);
  const taskKey = inCall ? 'call' : state.screen === 'game'
    ? 'task-' + state.step + (state.step >= 4 && state.step <= 6 ? '-' + state.phase : '')
    : state.screen;
  return (
    <GameContext.Provider value={{ state, dialogueBusy, dispatch: handleAction, soundEnabled, setSoundEnabled, visibleEntryCount, workVisible: shownPanel === 'work' && !state.debug && !(commonChannel && readingHistory) }}>
      {state.screen === 'title' ? <Splash /> : state.screen === 'brief' ? <Briefing /> : state.screen === 'arrival' ? <Arrival /> : <>
        <div className={workstation ? `location${isAuth ? ` location--auth location--${authPhase}` : ''}${revealingLaptop ? ' location--station-reveal' : ''}${powerOut ? ' location--outage' : ''}` : `scene-shell scene-shell--${state.screen}`}
          style={workstation ? { '--location': `url(${locationImage})` } : undefined}>
          {View && <EmergencyLighting />}
          <div className={workstation ? 'laptop' : 'scene-screen'} ref={measuringLaptop ? laptopRef : null}>
            <div className={workstation ? 'laptop-display' : 'scene-display'}>
              {workstation && <span className="laptop-webcam" aria-hidden="true" />}
            <div className="laptop-screen">
              {interferenceKey != null &&
                <div key={interferenceKey} aria-hidden="true" className="spider-interference" />}
              {revealingLaptop ? null : state.screen === 'birthday' ? <>
                {debugEnabled && <DebugDock />}
                <Birthday key={state.jumpCount}><Dossier /></Birthday>
              </> : View ? <>
                <Header dossier={dossier} dossierOpen={shownPanel === 'dossier'} onDossier={() => setPanel(shownPanel === 'dossier' ? 'work' : 'dossier')} />
                <div className={`grid work-grid ${commonChannel ? 'work-grid--protocol' : ''} ${shownPanel !== 'work' ? 'grid--full' : state.screen === 'game' && state.step === 0 ? 'grid--signal' : ''}`}>
                  <section key={taskKey + '-' + (state.jumpCount ?? 0)} className={'card workstation-task' + (inCall ? ' workstation-call' : '')} aria-label="Панель станции" inert={!!state.pendingAdvance && !inCall} hidden={shownPanel !== 'work'}>
                    {inCall ? <SpiderCall portrait={spiderImage} connected={speaking}
                      message={speaking ? latestEntry.message : ''} speaking={speaking} /> : commonChannel ? <Unpack voiceUrl={voiceUrl} /> : <View />}
                  </section>
                  {shownPanel === 'dossier' ? <Dossier /> : workstation && <Transcript key={state.jumpCount} entries={state.log.slice(0, visibleEntryCount)}
                    readingHistory={readingHistory} onReadingChange={setReadingHistory} commonChannel={commonChannel}
                    expanded={shownPanel === 'log'} onExpand={() => setPanel(shownPanel === 'log' ? 'work' : 'log')} />}
                </div>
              </> : authPhase === 'pull-back' ? (
                <div className="auth-title"><MissionTitle /></div>
              ) : <SignIn onSignIn={connect} connecting={authPhase !== 'callsign'} />}
            </div>
              {revealingLaptop && <BootScreen steady />}
            </div>
            {workstation && <LaptopBase />}
          </div>
        </div>
        {isAuth && authPhase === 'interference' && <div className="interference" aria-hidden="true"><i /><i /><i /></div>}
      </>}
    </GameContext.Provider>
  );
}
