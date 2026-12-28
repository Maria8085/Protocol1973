import { code } from './scenario.js';
import { firstRun } from './equipment.js';
import { fitIssue, orderIssue } from './vault.js';
import { reader, tuning } from './transfer.js';
import { planHint } from './plan.js';

function command({ order, phase }, more) {
  const sequence = phase ? ['session','fetch','verify','unpack','display'] : firstRun;
  const index = sequence.findIndex((key,i) => order[i] !== key);
  if (index < 0) return 'порядок верный. Нажмите «Подключиться».';
  if (!more && phase) return 'проверку целостности поставьте между получением архива и распаковкой.';
  const key = sequence[index];
  if (!order.includes(key)) return 'следующая строка — «' + code[key] + '». Нажмите на неё.';
  return 'перенесите «' + code[key] + '» на место № ' + (index + 1) + '. Используйте стрелки у строки.';
}

function wires({ cameraConnected, phase, values }, selected) {
  if (!cameraConnected) return 'подключитесь к камере в моих очках. У щитка я, схема будет у вас.';
  if (!phase) return 'нажмите «Снять старый жгут». Я уберу повреждённые провода.';
  const leads = [['line1','circle','круг'],['line2','triangle','треугольник'],['line3','square','квадрат']];
  const chosen = leads.find(([key]) => key === selected);
  if (chosen) return 'справа нажмите на контакт с той же меткой — ' + chosen[2] + '.';
  const next = leads.find(([key,shape]) => values[key] !== shape);
  if (!next) return 'все метки совпали. Нажмите «Передать схему», я закреплю провода.';
  return 'выберите провод ' + next[0].slice(-1) + ' слева, затем контакт «' + next[2] + '» справа. Старую связь можно заменить.';
}

function supplies(state, more) {
  if (state.phase === 0) return 'связь с замком есть. Нажмите «Открыть сейф». Я заберу носитель.';
  if (state.phase === 1) return 'откройте склад запчастей. Нам нужен привод для лотка, модель ПЛ-2.';
  if (state.values.pick === 'c' && state.inspected.has('c')) return 'с доставкой укладываемся. Нажмите «Заказать привод».';
  if (more) return 'выберите лот В и рассчитайте доставку. В сумме получится 1 260 рублей.';
  if (!state.values.pick) return 'сравните два исправных привода вместе с доставкой. Она у них разная.';
  return orderIssue(state);
}

function drives(state, view, more) {
  if (!state.phase) return view === 'pending'
    ? 'если на накладной стоит «Отменено», откройте ящик с проволочкой. Проверим, что под вторым лотком.'
    : 'откройте ящик с проволочкой. Поищем такой же привод под вторым лотком.';
  if (state.values.pick === 'right' && state.inspected.has('right')) return 'короткий корпус и две защёлки. Нажмите «Установить».';
  if (more) return 'выберите третий привод и нажмите «Повернуть». У него короткий корпус и две защёлки.';
  if (!state.values.pick) return 'нужен короткий корпус. Выберите привод и нажмите «Повернуть», покажу крепления.';
  return fitIssue(state);
}

function books({ phase, values, inspected }, view, more) {
  if (!phase) return 'нажмите «К журналам». Найдём время съёмки и проверим, кто на самом деле починил стенд.';
  const book = view || values.pick;
  if (book === 'c') return 'совпали и дело № 074, и дата. Нажмите «Подтвердить время».';
  if (book === 'a' && !values.lifted) return 'нажмите на загнутый уголок номера 074. Посмотрим, что под ним.';
  if (book === 'a') return 'под наклейкой дело № 041. Вернитесь к полке и откройте другой том.';
  if (book === 'b') return 'дело верное, но здесь 29 декабря. Нажмите «К полке» и проверьте другой том.';
  return more || inspected.size >= 2 ? 'откройте том III. Сверьте номер дела и дату, затем подтвердите время.'
    : 'откройте том. На одной странице должны совпасть две вещи — дело № 074 и 30 декабря 2025 года.';
}

function tapes({ phase, values, order }, view) {
  if (phase === 2) return view === 'watched'
    ? 'нажмите «К отчёту». Там выберем кадр, на котором видно, кто вернул стенд в строй.'
    : 'смотрите на рукав при установке вентилятора. Можно остановить запись или перетащить ползунок. Досмотрите до 00:06.';
  if (phase === 1) {
    if (!values.local) return 'пульт перехватила Паук. Нажмите «Взять управление», чтобы разблокировать перемотку.';
    if (!values.minute) return 'на счётчике полночь, пропуска больше нет. Нажмите «Соединить записи».';
    return 'верните ползунок в крайнее левое положение. На второй кассете должно быть 00:00.';
  }
  if (view === 'd30') return 'щёлкните по гнезду «Начало». Туда идёт кассета за 30 декабря.';
  if (view === 'd31') return 'выберите «Продолжение». Здесь начнётся новый день.';
  if (order[0] === 'd31' && order[1] === 'd30') return 'ленты перепутаны. Щёлкните сначала по одной установленной кассете, затем по другой.';
  if (order[0] !== 'd30') return 'сеанс начался до полуночи. Выберите кассету за 30 декабря, затем гнездо «Начало».';
  if (order[1] !== 'd31') return 'после полуночи уже 31 декабря. Поставьте эту ленту в «Продолжение».';
  return 'ленты в порядке. Нажмите «Воспроизвести».';
}

function evidence({ phase, values }, more) {
  if (phase) return 'кадр приложен. Нажмите «Вызвать агента Дайл», я покажу считыватель.';
  if (values.claim !== 'quit') return more ? 'в отчёте выберите строку 02. Мы видели, что мастер продолжил ремонт.'
    : 'перегрев был, в конце стенд работал. Что в отчёте сказано о самом мастере?';
  if (values.proof !== 'resume') return more ? 'выберите кадр 00:03. На рукаве виден номер 001, мастер ставит новый вентилятор.'
    : 'исправный стенд ещё не доказывает, кто его починил. Ищите момент, когда виден мастер за работой.';
  return 'эта пара доказывает ошибку. Нажмите «Оспорить отчёт», и кадр попадёт в досье.';
}

function receiver({ phase, values }, more) {
  if (phase === 2) return 'я держу кнопку. Нажмите «Подтвердить связь» на своей станции.';
  if (phase === 1) return 'зелёный сигнал вижу. Ответьте мне «Держите кнопку!». После моего ответа подтвердите связь.';
  if (values.socket !== reader.socket) return 'посмотрите номер гнезда на дисплее считывателя. На станции выберите ' + reader.socket + '.';
  const frequency = values.frequency ?? tuning.initial;
  return more ? 'поставьте ' + reader.frequency + ' кГц. Можно перетащить ползунок.'
    : 'гнездо верное. ' + (frequency < reader.frequency ? 'Увеличьте' : 'Уменьшите') + ' частоту до значения на дисплее считывателя.';
}

// view — выбор на панели, который нужен только для совета. Он не меняет ответ игрока.
export function stationHint(state, view, more = false) {
  if (state.screen === 'identity') return 'сравните эти истории с тем, что вспомнили у стенда. Подтвердите личность, чтобы перейти к передаче досье.';
  if (state.screen === 'candidate') return 'у нас все десять файлов. Нажмите «Передать моё досье», чтобы получить испытание.';
  if (state.screen === 'result') return 'смена прошла по плану. Нажмите «Запустить протокол» и следите за стенограммой.';
  if (state.screen !== 'game') return '';
  switch (state.step) {
    case 1: return command(state, more);
    case 2:
      if (state.values.archive !== 'A') return more ? 'подключите архив к резерву А.' : 'архиву нужны ровно четыре единицы. У какого резерва их столько же?';
      if (state.values.link !== 'B' || state.values.cool !== 'B') return 'у Б как раз хватит мощности на охлаждение и связь.';
      return 'обе нагрузки в пределах нормы. Нажмите «Подать питание».';
    case 3: return wires(state, view);
    case 4: return supplies(state, more);
    case 5: return drives(state, view, more);
    case 6: return books(state, view, more);
    case 7: return tapes(state, view);
    case 8: return evidence(state, more);
    case 9: return receiver(state, more);
    case 10: return planHint(state);
    default: return '';
  }
}
