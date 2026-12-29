import { useEffect } from 'react';
import { Button, useGame } from './ui.jsx';
import DailHint from './DailHint.jsx';
import { allowance, lots, parts, money } from './vault.js';
import Safe from './Safe.jsx';
import Drive from './Drive.jsx';
import vaultImage from '../art/scenes/vault.webp';
import toolboxImage from '../art/scenes/toolbox.webp';
import './vault.css';

const paths = {
  key:'M21 7a5 5 0 0 1-7 4.6L6 20H2v-4l8.4-8A5.4 5.4 0 1 1 21 7M16 6h1v1h-1Z',
  box:'M3 9h18v11H3zM8 9V5h8v4M3 13h18M10 12h4v3h-4z',
  camera:'M3 6h13v12H3zM16 10l5-3v10l-5-3Z',
  store:'m2 8 10-5 10 5v13H2zM6 21V10h12v11M6 14h12M6 17h12',
  arrow:'M3 12h18l-6-6m6 6-6 6',
  flip:'M3 10a9 9 0 0 1 16-3l2 3m0-6v6h-6m6 4A9 9 0 0 1 5 17l-2-3m0 6v-6h6',
  folder:'M2 5h7l3 3h10v12H2zM2 10h20',
  tool:'M20 3l-5 5 2 2 5-5a6 6 0 0 1-8 8l-8 8-3-3 8-8a6 6 0 0 1 9-7Z',
};

function Icon({ name }) {
  return <svg className="vt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function Feed({ children }) {
  return <section className="vt-panel vt-feed" aria-label="Камера очков агента Дайл" style={{'--vault':'url('+vaultImage+')'}}>
    <div className="vt-head">
      <span className="vt-live"><i />Прямая связь</span>
      <span>Агент Дайл <Icon name="camera" /></span>
      <DailHint />
    </div>
    {children}
  </section>;
}

function SafeView({ mode }) {
  const jammed = mode === 'jammed';
  return <Feed>
    <div className="vt-scene"><Safe mode={mode} /></div>
    <div className="vt-caption">
      <strong className={jammed ? 'vt-bad' : ''}>{jammed ? 'Замок открыт · Лоток заклинило' : 'Сейф на связи'}</strong>
      <span>{jammed ? 'Треснула шестерня. Нужен привод ПЛ-2.' : 'Запасные провода держат. Можно запускать выдачу.'}</span>
    </div>
    <div className="vt-actions">
      <span>{jammed ? 'Запчасти' : 'Хранилище'} · Подвал</span>
      {jammed ? <Button action="catalog" className="vt-primary"><Icon name="store" />Открыть склад</Button>
        : <Button action="open-safe" className="vt-primary"><Icon name="key" />Открыть сейф</Button>}
    </div>
  </Feed>;
}

function StoreHeader({ status }) {
  return <div className="vt-head vt-store-head">
    <span><Icon name="store" />Склад запчастей</span>
    <span>Деловая колбаса</span>
    <DailHint value={status} />
  </div>;
}

function Route() {
  return <div className="vt-route"><span>Пневмопочта</span><Icon name="arrow" /><b>Подвал · Пост № 3</b></div>;
}

function Catalog() {
  const { state: { values, inspected } } = useGame();
  const choice = lots.find(item => item.id === values.pick);
  const known = choice && inspected.has(choice.id);
  const total = known ? choice.price + choice.shipping : 0;
  const fault = known && (total > allowance || choice.damaged);
  let status = 'Выберите исправный привод и узнайте цену с доставкой.';
  if (choice) status = known ? 'Итого с доставкой' : 'Рассчитайте доставку к сейфу.';
  return <section className="vt-panel" aria-label="Заказ привода">
    <StoreHeader />
    <div className="vt-order-head">
      <Drive />
      <div><strong>Привод лотка ПЛ-2</strong><small>Короткий корпус · 2 защёлки</small></div>
      <div className="vt-limit"><small>Бюджет</small><strong>{money(allowance)}</strong></div>
    </div>
    <Route />
    <div className="vt-lots" role="group" aria-label="Предложения склада">
      <div className="vt-lot vt-labels"><span>Лот</span><span>Состояние</span><span>Цена</span><span>Доставка</span></div>
      {lots.map(item => <Button className="vt-lot" key={item.id} action="pick" value={item.id} aria-pressed={choice === item}>
        <b>{item.label}</b>
        <span className={item.damaged ? 'vt-bad' : 'vt-good'}>{item.damaged ? 'Сломана защёлка' : 'Исправен'}</span>
        <span>{money(item.price)}</span>
        <span>{inspected.has(item.id) ? money(item.shipping) : '—'}</span>
      </Button>)}
    </div>
    <div className="vt-actions vt-invoice">
      <div className={fault ? 'vt-bad' : ''} role="status">{status}
        <strong style={{visibility: known ? 'visible' : 'hidden'}}>{money(total)}</strong>
      </div>
      {known ? <Button action="check" className="vt-primary">Заказать привод</Button>
        : <Button action="invoice" className="vt-primary" disabled={!choice}>Рассчитать доставку</Button>}
    </div>
  </section>;
}

export function OrderParts() {
  const { state } = useGame();
  if (state.phase === 2) return <Catalog />;
  return <SafeView mode={state.phase ? 'jammed' : 'ready'} />;
}

function Receipt() {
  const { state, visibleEntryCount } = useGame();
  const cancelled = visibleEntryCount >= state.cancelAt;
  const order = lots.find(item => item.id === 'c');
  return <section className="vt-panel" aria-label="Накладная склада">
    <StoreHeader status={cancelled ? 'cancelled' : 'pending'} />
    <div className="vt-receipt-space">
      <div className="vt-ticket">
        <div className="vt-ticket-top"><strong>ЗАЯВКА № 053</strong><i /></div>
        <div className="vt-ticket-line"><Drive back /><div><b>Привод лотка ПЛ-2</b><span>Короткий корпус</span><span>Две боковые защёлки</span></div></div>
        <div className="vt-ticket-address"><span>Подвал · Пост № 3</span><b>{money(order.price + order.shipping)}</b></div>
        <div className="vt-seal" key={String(cancelled)} data-cancelled={cancelled}>{cancelled ? 'Заказ отменён' : 'Заказ принят'}</div>
      </div>
    </div>
    <div className="vt-actions">
      <span role="status">{cancelled ? 'Паук остановила выдачу детали.' : 'Ожидаем отправку…'}</span>
      {visibleEntryCount >= state.toolboxAt && <Button action="toolbox" className="vt-primary"><Icon name="box" />Открыть ящик</Button>}
    </div>
  </section>;
}

function ToolTray() {
  const { state: { values, inspected }, dispatch, workVisible, dialogueBusy } = useGame();
  const selected = parts.find(part => part.id === values.pick);
  const back = selected && !!values[selected.id];
  const seen = selected && inspected.has(selected.id);
  const needsTurn = Boolean(selected && !seen);
  useEffect(() => {
    if (dialogueBusy || !workVisible || !needsTurn || inspected.size || values.flipPrompt) return;
    const timer = window.setTimeout(() => dispatch({ action: 'remind-flip' }), 10000);
    return () => window.clearTimeout(timer);
  }, [dialogueBusy, workVisible, needsTurn, inspected.size, values.flipPrompt, dispatch]);
  return <Feed>
    <div className="vt-lens">
      <div className="vt-zoom">
        {selected ? <div key={selected.id} className="vt-spin" data-back={back}>
          <div><Drive {...selected} /></div>
          <div><Drive {...selected} back /></div>
        </div> : <img className="vt-box-image" src={toolboxImage} alt="Полевой ящик" />}
      </div>
      <div className="vt-spec">
        <div><small>Нужен ПЛ-2</small><strong>Короткий корпус</strong><span>Две защёлки</span></div>
        {selected && <div role="status">
          <small>В кадре</small>
          <strong>{selected.long ? 'Длинный' : 'Короткий'} корпус</strong>
          <span>{seen ? selected.clips === 1 ? 'Одна защёлка' : 'Две защёлки' : 'Крепления сзади'}</span>
        </div>}
      </div>
    </div>
    <div className="vt-tray" role="group" aria-label="Полевой ящик">
      {parts.map((part, index) => <Button key={part.id} action="pick" value={part.id} aria-label={'Привод ' + (index + 1)}
        aria-pressed={part === selected} className="vt-part">
        <Drive {...part} back={!!values[part.id]} />
      </Button>)}
    </div>
    <div role="status" className="vt-tip">
      {!selected ? 'Выберите привод, чтобы рассмотреть его поближе.'
        : !seen ? 'Попросите агента Дайл повернуть привод.' : 'Сверьте длину корпуса и число защёлок.'}
    </div>
    <div className="vt-actions">
      <Button action="flip" data-needs-turn={needsTurn} className={needsTurn && values.flipPrompt && !inspected.size ? 'vt-turn-prompt' : ''} disabled={!selected}><Icon name="flip" />Повернуть</Button>
      <Button action="check" disabled={!seen} className="vt-primary"><Icon name="tool" />Установить</Button>
    </div>
  </Feed>;
}

export function FieldCamera() {
  const { state } = useGame();
  return state.phase ? <ToolTray /> : <Receipt />;
}

export function CaseCard() {
  return <div className="vt-card">
    <div><b>Дело № 074</b><time dateTime="2025-12-30">30.12.2025</time></div>
    <strong>УРВВ · Кандидат для «Парадокса» — Объект 001</strong>
    <span>По отчёту мастер бросил ремонт. Через восемь минут стенд прошёл испытание.</span>
    <span><b>Кто закончил ремонт?</b> Дежурный в этой смене — 001. Запись можно посмотреть на складе. Найдите время начала сеанса в журнале.</span>
  </div>;
}

export function CaseFound() {
  return <Feed>
    <div className="vt-scene vt-found"><Safe mode="open" /></div>
    <CaseCard />
    <div className="vt-actions">
      <span>Носитель получен</span>
      <Button action="books" className="vt-primary"><Icon name="folder" />К журналам</Button>
    </div>
  </Feed>;
}
