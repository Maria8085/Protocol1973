import { useRef, useState } from 'react';
import { agentName } from './dialogue.js';
import { agenda } from './scenario.js';
import { firstConflict, planColumns, planTimes } from './plan.js';
import DailHint from './DailHint.jsx';
import { useGame } from './ui.jsx';
import papa from '../art/papa.webp';
import dail from '../art/dail.webp';
import homa from '../art/homa.webp';
import './schedule.css';

const portraits = [papa, dail, homa];
const requests = [
  ['power', 'Дежурный', 'Нужна связь к 9:10.'],
  ['transfer', 'Ночная смена', 'Подтвердите приём смены, и мы домой.'],
  ['display', 'Коллеги', 'К 9:30 — поздравление на табло!'],
];
const symbols = {
  paradox: 'M12 2 23 21H1L12 2Zm-3 5 6 10H4m15 4L12 9l-5 8M9 13h9',
  info: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 11v5m0-9v.4',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v5l3 2',
  undo: 'M9 5 3 11l6 6M4 11h10q6 0 6 7',
  play: 'M7 4v16l12-8L7 4Z',
  swap: 'M8 20V4L4 8m12-4v16l4-4',
  power: 'M14 2 4 14h7l-1 8 10-12h-7l1-8Z',
  transfer: 'M3 8h17l-5-5m6 13H4l5 5',
  display: 'M3 4h18v13H3zM8 21h8m-4-4v4M7 9h10m-10 4h6',
};

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={symbols[name]} /></svg>;
}

function Conditions({ popup }) {
  return (
    <dialog ref={popup} className="shift-conditions" aria-labelledby="shift-conditions-title">
      <h2 id="shift-conditions-title">Как составить план смены</h2>
      <div className="shift-guide">
        <p>Столбец — агент. Строка — одно время для всех.</p>
        <p>Меняйте карточки внутри столбца двумя нажатиями или перетаскиванием.</p>
      </div>
      <section><div><strong>Передача смены</strong>
        <p>Подайте питание и проверьте модули одновременно. Затем, пока агент Дайл держит кнопку, примите смену и сообщите дежурному.</p>
      </div></section>
      <section><div><strong>Окно обслуживания</strong>
        <p>До передачи смены согласуйте окно. Когда смена уйдёт, откройте его на 10 минут.</p>
      </div></section>
      <section><div><strong>Табло у входа</strong>
        <p>В открытом окне снизьте охлаждение и запишите поздравление. Затем верните охлаждение, закройте окно и проверьте табло.</p>
      </div></section>
      <p>Зелёная линия — верное совпадение. Лампочка — подсказка агента Дайл.</p>
      <form method="dialog"><button className="primary">К плану смены</button></form>
    </dialog>
  );
}

export default function Schedule() {
  const { state, dispatch } = useGame();
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const popup = useRef(null);
  const drag = useRef(null);
  const names = agenda.map(({ agent }) => agentName(agent === 'Папа' ? state.agent : agent));
  const columns = planColumns(state);
  const conflict = firstConflict(columns);
  const selectedAction = selected && agenda[selected.lane].items[columns[selected.lane][selected.row]];
  const errorRow = state.notice ? conflict?.row : -1;

  function exchange(lane, from, to) {
    setSelected(null);
    if (from === to) return;
    const move = { action: 'swap-plan', field: agenda[lane].agent, value: [from, to] };
    setHistory(previous => [...previous, move]);
    dispatch(move);
  }

  function choose(lane, row) {
    if (selected?.lane === lane) exchange(lane, selected.row, row);
    else setSelected({ lane, row });
  }

  function undo() {
    setSelected(null);
    dispatch(history.at(-1));
    setHistory(previous => previous.slice(0, -1));
  }

  function navigate(event, lane, row) {
    const offset = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    const target = row + offset;
    if (!planTimes[target]) return;
    const panel = event.currentTarget.closest('.shift-grid');
    panel.querySelector('[data-slot="' + lane + '-' + target + '"]').focus();
  }

  return (
    <section className="shift-plan" aria-label="План смены" onKeyDown={event => {
      if (event.key === 'Escape') setSelected(null);
    }}>
      <div className="shift-heading">
        <strong><Icon name="paradox" /> Парадокс <span>/</span> План смены</strong>
        <div className="shift-tools" onClickCapture={() => setSelected(null)}>
          <button type="button" aria-haspopup="dialog" onClick={() => popup.current.showModal()}>
            <Icon name="info" />Условия
          </button>
          <DailHint className="shift-help" />
        </div>
      </div>
      <Conditions popup={popup} />
      <ul className="shift-requests" aria-label="Три заявки на утро">
        {requests.map(([icon, author, text]) => <li key={icon}>
          <Icon name={icon} />
          <span><b>{author}</b> «{text}»</span>
        </li>)}
      </ul>
      <div className="shift-grid">
        <div className="shift-row shift-head">
          <span><Icon name="clock" /></span>
          {names.map((name, lane) => (
            <div className="shift-agent" key={lane} title={name}>
              <span className="shift-face"><img src={portraits[lane]} alt="" /></span>
              <strong>{name}</strong>
            </div>
          ))}
        </div>
        {planTimes.map((time, row) => (
          <div className="shift-row" key={time} data-error={errorRow === row}>
            <span className="shift-time">{time}</span>
            {columns.map((column, lane) => {
              const label = agenda[lane].items[column[row]];
              const active = selected?.lane === lane && selected.row === row;
              const linked = column[row] === String(row) && columns[lane + 1]?.[row] === String(row);
              const wrong = errorRow === row && column[row] !== String(row);
              return (
                <button key={lane} type="button" className="shift-card" data-slot={lane + '-' + row}
                  data-linked={linked} data-target={selected?.lane === lane && !active}
                  aria-label={names[lane] + ', ' + time + ', ' + label}
                  aria-pressed={active} aria-invalid={wrong} draggable
                  onKeyDown={event => navigate(event, lane, row)}
                  onClick={() => choose(lane, row)}
                  onDragStart={event => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', label);
                    drag.current = { lane, row };
                    setSelected(drag.current);
                  }}
                  onDragOver={event => {
                    if (drag.current?.lane === lane) event.preventDefault();
                  }}
                  onDrop={event => {
                    event.preventDefault();
                    if (drag.current?.lane === lane) exchange(lane, drag.current.row, row);
                  }}
                  onDragEnd={() => { drag.current = null; setSelected(null); }}>
                  <span key={column[row]}>{label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="shift-status" role="status" data-error={!selected && !!state.notice}>
        <Icon name={selected || !state.notice ? 'swap' : 'info'} />
        {selectedAction?.endsWith(' окно') ? 'Окно длится 10 минут. Выберите вторую карточку.'
          : selected ? 'Теперь выберите вторую карточку в том же столбце.'
          : state.notice ? state.notice[0].toUpperCase() + state.notice.slice(1)
          : !conflict ? 'Все действия на своих местах. Нажмите «Запустить план».'
          : 'Чтобы поменять время, нажмите две карточки в одном столбце.'}
      </div>
      <div className="shift-actions">
        <button type="button" onClick={undo} disabled={!history.length}><Icon name="undo" />Отменить ход</button>
        <button type="button" className="primary" data-action="check" onClick={() => {
          setSelected(null);
          dispatch({ action: 'check' });
        }}><Icon name="play" />Запустить план</button>
      </div>
    </section>
  );
}
