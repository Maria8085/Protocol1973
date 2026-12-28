import { transferAction } from './transfer.js';
import { endMinute, reelOrder, placeReel, tapeIssue, report, journal, reportIssue } from './archive.js';
import { stationHint } from './hints.js';
import { planStart, planTimes, planError } from './plan.js';
import { archiveCounts, agenda, checkpoints, dossierReminders, taskDialogue } from './scenario.js';
import { lots, parts, fitIssue, orderIssue, money, allowance } from './vault.js';
import { diagnoseRun, firstRun, restoredRun, powerStatus } from './equipment.js';
import { adjacent, signalError, signalHint } from './signal.js';
import { arrivalLines, assignment, choices, opening, recordingStart } from './briefing.js';
import { toPlayer, withCallSign } from './dialogue.js';
import radio from './radio.json' with { type: 'json' };

export function initialState() {
  return { agent: '', screen: 'title', step: 0, phase: 0, values: {}, order: [], log: [], briefingArchived: false, arrivedThrough: 0, arrivalLineCount: 0, files: 0, dossierFrom: 0, dossierReminded: false, readFiles: new Set(), notice: '', asked: new Set(), inspected: new Set(), finalLine: 0, debug: false };
}

export function dossierStatus(state, delivered) {
  const visible = state.files > 0 && delivered >= state.dossierFrom;
  return { visible, unread: visible ? state.files - state.readFiles.size : 0 };
}

export function dossierReminder(state) {
  if (state.debug || state.dossierReminded || state.files <= state.readFiles.size) return null;
  if (state.screen === 'identity') return dossierReminders.identity;
  if (state.screen !== 'game' || state.phase !== 0) return null;
  const line = dossierReminders[state.step];
  return line && line.file < state.files && !state.readFiles.has(line.file) ? line : null;
}

export function advance(current, { action, value = '', field, heardThrough }, data) {
  const talking = heardThrough < current.log.length;
  if (talking && ['station-hint','signal-hint','remind-flip','dossier-reminder'].includes(action)) return current;
  if (current.pendingAdvance && !['finish-dialogue','read-file','debug','jump'].includes(action)) return current;
  const state = structuredClone(current);

  function speak(agent, message, channel = 'Инкогнито', player = false, direction) {
    const entry = { agent, message: withCallSign(message, state.agent), channel, player, direction };
    // В записи звучит «Агент». На экране остаётся позывной игрока.
    const speaker = player ? 'Папа' : agent.split(' · ')[0];
    const id = radio[speaker + ': ' + message.replaceAll(' {позывной}', '')];
    if (id) entry.radioId = id;
    state.log.push(entry);
  }
  const player = message => speak(state.agent, message, 'Инкогнито', true);
  const system = message => speak('Система',message);

  function activateProtocol() {
    state.screen = 'unpack';
    state.finalLine = 0;
    finalDialogue();
  }

  function finalDialogue() {
    const [speaker, message] = data.final[state.finalLine];
    const isPlayer = speaker === 'Папа';
    speak(isPlayer ? state.agent : speaker, message, state.finalLine === data.final.length - 1 && speaker === 'Система' ? 'Инкогнито' : 'Общий канал', isPlayer);
  }

  function archiveBriefing() {
    if (state.briefingArchived) return;
    if (!state.log.some(line => line.message === recordingStart)) system(recordingStart);
    for (const [agent, message, direction] of opening) speak(agent, message, 'Инкогнито', false, direction);

    for (const id of state.asked) {
      const choice = choices.find(([key]) => key === id);
      if (!choice) continue;
      const [, question, answer, speaker = 'Хома'] = choice;
      player(question);
      speak(speaker, answer);
    }
    for (const [id, question, answer, speaker = 'Хома'] of choices) {
      if (id === 'access' || state.asked.has(id)) continue;
      speak(state.agent, question, 'Материалы брифинга', true);
      speak(speaker, answer, 'Материалы брифинга');
    }
    player(choices.find(([id]) => id === 'access')[1]);
    for (const [agent, message] of assignment) speak(agent, message);
    state.briefingArchived = true;
  }

  function archiveArrival() {
    archiveBriefing();
    for (const [, , agent, message] of arrivalLines.slice(state.arrivalLineCount)) speak(agent, message);
    state.arrivalLineCount = arrivalLines.length;
    if (!state.arrivedThrough) state.arrivedThrough = state.log.length;
  }
  // До объединения каналов склад видит попытки доступа, но не позывные команды.
  function external(message, direction) {
    speak('Паук', message, 'Связь объекта', false, direction);
  }

  function interruptAlgorithm() {
    system('Входящий видеовызов со склада. Отправитель — Паук. Связь односторонняя. Кадр с камеры сохранён в стенограмме.');
    state.callAt = state.log.length;
    external('Так-так… А у нас, оказывается, крысы завелись. Ну, посмотрим, на что вы способны.', 'spider-call');
    speak('Дайл','Агент {позывной}, Паук пометила архив как повреждённый. Проверьте копию сразу после получения, иначе станция её не откроет.');
    state.phase = 1;
    state.order = [...restoredRun];
    state.notice = '';
  }
  function explain(step, direction) {
    for (const [agent, message] of taskDialogue[step]) speak(agent, message, 'Инкогнито', false, direction);
  }

  function resetTask(step) {
    Object.assign(state, {
      step, phase: 0, lastHint: null, dossierReminded: false, callAt: null, cancelAt: null, cameraConnected: false, values: {}, order: [], notice: '', position: 0, inspected: new Set(),
    });
  }

  function enter(step) {
    resetTask(step);
    if (step === 0) player('Агент Хома, ваш разовый пропуск сработал. Я в серверной. По дороге ни души.');
    if(step===2) {
      external('До архива, значит, дошли. Дальше не пройдёте. А я пока выясню, кто вы такие.', 'spider-power');
      system('Ноутбук перешёл на аккумулятор. Серверная стойка обесточена.');
    }
    if(step===3) {
      system('Внимание! Проводка вышла из строя. Нет связи с сейфом.');
      speak('Дайл','Агент {позывной}, я у щитка в подвале. Тут записка на изоленте. «Временно. До понедельника».');
      player('Агент Дайл, а какого именно понедельника?');
      speak('Дайл','Судя по слою пыли, мы лет на двадцать опоздали.');
      speak('Дайл','Старая изоляция рассыпалась. Провода едва держались.');
      player('Агент Дайл, давайте временно заменим провода. Нам бы только сейф открыть.');
    }
    if(step===5) {
      system('Заявка на привод ПЛ-2 принята. Доставка в подвал, к посту № 3.');
      external('Привод для лотка моего сейфа? И вы ещё хотите, чтобы я сама его вам прислала? Отменяю заказ.');
      state.cancelAt = state.log.length;
      speak('Хома','На складе «Деловой колбасы» Паук видит и список деталей, и адрес доставки. Теперь она знает, что мы у сейфа.');
      player('Агент Дайл, вы какой ящик взяли? С нормальным замком или с проволочкой?');
      speak('Дайл','С проволочкой.');
      player('Так это же мой! Агент Дайл, посмотрите под вторым лотком. Я туда приводы от старых принтеров складывал.');
      state.toolboxAt = state.log.length;
      speak('Дайл','Тут пакет с надписью «Вдруг пригодится».');
      player('Ну вот и «вдруг».');
    }
    if(step===6) {
      speak('Дайл','«Парадокс» у меня! Под ним нашла папку с отчётом о ремонте. Сверху записка УРВВ: «Для запуска выбран Объект 001».');
      player('Агент Хома, похоже, «Деловая колбаса» продвинулась дальше нас. Давайте посмотрим, до чего они дошли.');
      speak('Хома','Агент {позывной}, они уже выбрали кандидата. Из наших попыток мы знаем, что «Парадокс» подбирает испытание по досье. Посмотрим, почему выбрали именно его.');
      player('Агент Дайл, а что там в отчёте?');
      speak('Дайл','Открыла папку. Дело № 074. В отчёте написано, что мастер бросил ремонт. К отчёту подшита выписка из журнала: через восемь минут стенд прошёл испытание. Тут и опись: на складе есть копии журналов и две кассеты с камеры у стенда.');
      player('Может, за него кто-то доделал?');

      speak('Дайл','Проверим. В прошлом году испытывали стенд. Когда он встал, вызвали дежурного техника. В ту смену у него на рукаве был номер 001. Агент {позывной}, найдите время начала сеанса, я поставлю запись.');
    }
    if(step===7) {
      state.order = [null,null];
      speak('Дайл','Начало в 23:58. А на полях пометка «Окончен в 00:06». Сеанс перешёл через полночь.');
      player('Агент Дайл, посмотрим, какой номер на рукаве у того, кто вернул стенд в строй.');
      speak('Дайл','Агент {позывной}, обе кассеты у меня. Поставлю их по вашей схеме. Проигрыватель подключён к сети склада, вывожу вам пульт.');
    }
    if(step===8) {
      player('Агент Дайл, я этот стенд помню. Покажите-ка, что они там написали.');
      system('Дело № 074. Открыт отчёт о ремонте стенда.');
      speak('Хома','Я отметила три момента на записи. Один из них опровергает вывод в отчёте.');
      external('Так. Сначала мой сейф, теперь личное дело мастера. А вот его я вам не отдам.');
    }
    if(step===9) {
      state.files = archiveCounts[9];
      speak('Хома','Готово! Расшифровала последнюю запись из архива склада. «Протокол экстренной поддержки». Теперь у нас все десять файлов.');
      player('Агент Дайл, вы уже у считывателя?');
      speak('Дайл','Да, я за перегородкой. Носитель в считывателе. Держу кнопку. Агент {позывной}, видите дисплей считывателя?');
    }
    if(step===10) {
      speak('Дайл','Агент {позывной}, у меня остался один вопрос. Старый вентилятор вы хоть выбросили?');
      player('Агент Дайл, с таким-то разъёмом? В ящике лежит.');
      state.screen='identity';
    }
    if (step < 10 && step !== 6) explain(step);
  }
  function introduceDossier() {
    system('Защищённый канал открыт. К последней заявке на выдачу из сейфа приложен первый файл досье Объекта 001.');
    player('Агент Хома, а что это за досье?');
    speak('Хома','Сама пока изучаю. Агент {позывной}, вывожу вам папку. А на полях буду отмечать всё, что покажется странным.');
    // В журнал попадает весь диалог сразу, а на экране реплики появляются по одной.
    state.dossierFrom = state.log.length;
    speak('Дайл','В источнике указано УРВВ. Поищу, что это за обозначение.');
  }

  function showResult() {
    system('Модель смены завершена. Выполнены все три заявки.');
    speak('Хома','Агент {позывной}, смотрите: всем троим помогли, и носитель открылся. А мы в прошлых попытках каждый раз выбирали, кому отказать.');
    speak('Дайл','Агент Хома, «Парадокс» снова в кейсе. Мы готовы к выходу.');
    system('Заключение отправлено в Управление. В личной почте «Инкогнито» одно отложенное сообщение на 30 декабря. Код — «Протокол 1973».');
    state.screen = 'result';
  }

  function next() {
    if (talking) {
      state.pendingAdvance = 'complete';
      return;
    }
    state.files=archiveCounts[state.step];
    if (state.step === 0) introduceDossier();
    if(state.step===3) {
      speak('Дайл','Запасные провода на месте. Жгут закреплён синей изолентой. Пишу «До вторника».');
      system('Связь с сейфом восстановлена. Команда выдачи из архива готова. Открыты два технических файла досье. Идёт расшифровка остальных.');
      speak('Дайл','Агент Хома, нашла возле сейфа бумажную копию запроса УРВВ. Тут номер операции и ответ технического архива. Показываю в камеру.');
      speak('Хома','Судя по запросу, УРВВ искало мастеров, которые после аварии вернули оборудование в строй. А вот ответ архива: «На каждого мастера — отдельная подборка отчётов. Имена удалены».');
    }
    if(state.step===9) {
      system('Станция видит считыватель. Канал к «Парадоксу» открыт.');
      player('Принято, агент Дайл. Можно отпускать.');
    }
    if (heardThrough < state.log.length) {
      state.pendingAdvance = 'enter';
      return;
    }
    if(state.step===10) return showResult();
    enter(state.step+1);
  }

  function skipFootage() {
    state.phase = 1;
    state.order = [...reelOrder];
    state.values.minute = 4;
    state.notice = '';
    external('Восемь минут смотреть, как кто-то возится с железками? Давайте сразу к финалу.');
    system('Внешняя перемотка. На второй кассете пропущены первые четыре минуты.');
    speak('Дайл','Агент {позывной}, сравните два кадра. В полночь горит «Перегрев», а в 00:04 стенд уже работает. Верните вторую кассету к началу.');
  }

  function showRecording() {
    state.phase = 2;
    state.order = [...reelOrder];
    state.values = { local: true, minute: 0 };
    state.notice = '';
    system('Запись восстановлена. Камера 04, испытательный стенд. Воспроизведение ускорено в 30 раз.');
    speak('Дайл','Агент {позывной}, смотрите, кто ставит новый вентилятор. Чтобы прочесть номер на рукаве, можно нажать паузу.');
  }

  function check() {
    const values=state.values;
    const matches = expected=>Object.entries(expected).every(([key,value])=>values[key]===value);
    switch(state.step) {
      case 0: {
        state.notice = signalError(state.order);
        if (state.notice) system(state.notice);
        else next();
        return;
      }
      case 1: {
        const problem = diagnoseRun(state.order, state.phase);
        if (problem) {
          state.notice = problem.error;
          system(state.notice);
        } else if (!state.phase) {
          if (talking) state.pendingAdvance = 'call';
          else interruptAlgorithm();
        } else next();
        return;
      }
      case 2:
        state.notice = powerStatus(values).error;
        if (state.notice) system(state.notice);
        else next();
        return;
      case 3:
        if (!state.cameraConnected) state.notice = 'Подключитесь к камере агента Дайл.';
        else if (!state.phase) state.notice = 'Сначала снимите повреждённый жгут.';
        else if (!matches({line1:'circle',line2:'triangle',line3:'square'})) {
          state.notice = 'Проверьте форму меток. Есть несовпадение.';
          speak('Дайл', toPlayer(state.notice));
        } else next();
        return;
      case 4:
      case 5:
        if (state.phase !== (state.step === 4 ? 2 : 1)) return;
        state.notice = state.step === 4 ? orderIssue(state) : fitIssue(state);
        if (state.notice) speak('Дайл', toPlayer(state.notice));
        else next();
        return;
      case 6:
        if (!state.phase) return;
        if (!state.inspected.has(values.pick)) state.notice = 'Откройте один из журналов и изучите запись.';
        else if (values.pick === 'a') state.notice = values.lifted ? 'В журнале дело № 041. Нам нужно № 074.' : 'Нажмите на загнутый уголок номера 074.';
        else if (values.pick === 'b') state.notice = 'Дело то же, а запись сделана на день раньше.';
        else if (values.pick === 'c') next();
        return;
      case 7:
        if (state.phase === 2) return;
        state.notice = tapeIssue(state);
        if (!state.notice) {
          if (!state.phase) skipFootage();
          else showRecording();
        }
        return;
      case 8:
        if (state.phase) return;
        state.notice = reportIssue(values);
        if (!state.notice) {
          state.phase = 1;
          state.files = archiveCounts[8];
          system('Файл 9 из 10. Выдержка подтверждена. К досье приложен кадр с камеры 04 за 00:03.');

          player('Агент Хома, вот и ошибка. Пишут, что мастер бросил ремонт, а на записи он сам ставит новый вентилятор.');
          speak('Хома','На рукаве видно номер 001. Теперь в деле есть подтверждение, кто закончил ремонт.');
          speak('Хома','Проверю последнюю запись в архиве склада. Агент Дайл, отнесите «Парадокс» в серверную. Считыватель за перегородкой, у дальней стойки.');
          speak('Дайл','Агент {позывной}, пока вы настраиваете связь с ноутбука, я буду держать кнопку у стойки. Вызовите меня, покажу панель.');
        }
        return;
      case 9:
        return;
      case 10: {
        const problem = planError(state);
        if (!problem) next();
        else {
          state.notice = problem[0].toUpperCase() + problem.slice(1);
          speak('Хома', toPlayer(problem));
        }
        return;
      }
    }
  }

  function jumpTo(id) {
    if(!checkpoints.some(([key])=>key===id)) return;
    delete state.pendingAdvance;
    state.debug=false;
    state.jumpCount = (state.jumpCount ?? 0) + 1;
    state.files=0;
    state.dossierFrom=0;
    state.readFiles.clear();
    state.notice='';
    state.finalLine=0;
    if(id==='title'||id==='auth') {
      state.log=[];
      state.briefingArchived=false;
      state.asked=new Set();
      state.arrivedThrough=0;
      state.arrivalLineCount=0;
      state.agent='';
      state.screen=id;
      return;
    }
    if(!state.agent)state.agent='Север';
    if (id === 'brief') state.asked = new Set();
    else if (id === 'arrival') archiveBriefing();
    else archiveArrival();
    const step = id==='algorithm'?1:['calendar','footage'].includes(id)?7:id.startsWith('step')?Number(id.slice(4)):-1;
    if(step>=0) {
      state.screen='game';
      state.files=archiveCounts[step-1]??0;
      if (step === 10) {
        resetTask(10);
        startTrial();
        return;
      }
      if (id === 'step1') introduceDossier();
      if(id==='algorithm') {
        resetTask(step);
        interruptAlgorithm();
      } else enter(step);
      if(id==='calendar')skipFootage();
      if(id==='footage')showRecording();
      return;
    }
    if (id === 'candidate' || id === 'result') resetTask(10);
    state.screen=id;
    if(['candidate','identity','result','unpack','birthday'].includes(id))state.files=10;
    if (id === 'identity') enter(10);
    if (id === 'result') showResult();
    if(id==='unpack')finalDialogue();
  }

  function startTrial() {
    system('Досье принято. Десять служебных записей получены. Агент {позывной}, персональное испытание готово.');
    state.screen = 'game';
    explain(10);
  }

  function signIn() {
    const agent = value.trim().replace(/^(?:агент\s+)+/iu, '').slice(0, 24);
    if (!agent) return;
    state.agent=agent;
    state.screen='brief';
    system(recordingStart);
  }

  if (state.screen === 'game' && state.step === 9 && (action.startsWith('transfer-') || action === 'check')) {
    if (transferAction(state, action, value, { speak, system, player, external })) next();
    return state;
  }

  switch(action){
      case 'finish-dialogue': {
        if (!state.pendingAdvance || heardThrough !== state.log.length) return current;
        const pending = state.pendingAdvance;
        delete state.pendingAdvance;
        if (pending === 'complete') next();
        else if (pending === 'call') interruptAlgorithm();
        else if (pending === 'trial') startTrial();
        else if (pending === 'unpack') activateProtocol();
        else enter(state.step+1);
        break;
      }
      case 'signIn': signIn(); break;
      case 'arrival-line':
        if (state.screen === 'arrival' && value === state.arrivalLineCount && arrivalLines[value]) {
          speak(...arrivalLines[value].slice(2));
          state.arrivalLineCount++;
        }
        break;
      case 'connect-camera':
        if (state.screen === 'game' && state.step === 3 && !state.cameraConnected) {
          state.cameraConnected = true;
          state.notice = '';
          speak('Дайл','Видите старый жгут? На сгибе все три провода переломились.');
        }
        break;
      case 'remove-loom':
        if (state.screen === 'game' && state.step === 3 && state.cameraConnected && state.phase === 0) {
          state.phase = 1;
          state.notice = '';
          speak('Дайл','Старые провода сняты. Агент {позывной}, покажите на экране, куда поставить запасные. На штекерах и гнёздах есть метки.');
        }
        break;
      case 'field':
        if (state.step === 3) {
          if (!state.cameraConnected || !state.phase || !['line1','line2','line3'].includes(field)) break;
          if (value && !['circle','triangle','square'].includes(value)) break;
          for (const key of Object.keys(state.values)) {
            if (state.values[key] === value) delete state.values[key];
          }
        }
        if (state.step === 2 || state.step === 3) state.notice = '';
        if (!value && (state.step === 2 || state.step === 3)) delete state.values[field];
        else state.values[field] = value;
        break;
      case 'debug':state.debug=!state.debug;break;
      case 'jump':jumpTo(value);break;
      case 'start': state.screen='auth';break;
      case 'brief-choice':
        if (state.screen === 'brief' && choices.some(([id, , answer]) => id === value && answer)) state.asked.add(value);
        break;
      case 'arrival':archiveBriefing();state.screen='arrival';break;
      case 'game':
        archiveArrival();
        state.screen='game';enter(0);break;
      case 'dossier-reminder': {
        const line = dossierReminder(state);
        if (line) {
          speak(line.agent, line.message);
          state.dossierReminded = true;
        }
        break;
      }
      case 'read-file':
        if (Number.isInteger(value) && value >= 0 && value < state.files) state.readFiles.add(value);
        break;
      case 'recognize':
        if (state.screen !== 'identity' || state.files !== 10) break;
        player('Подтверждаю. Это я.');
        player('Агент Хома, это вы про тот вечер, когда мне позвонили? Я ведь просто остался на связи.');
        speak('Хома','Агент {позывной}, вы ещё спросили, с чем помочь в первую очередь. Я это запомнила.');
        state.screen = 'candidate';
        break;
      case 'submit-dossier':
        if (state.screen !== 'candidate' || state.files !== 10) break;
        player('Передаю своё досье «Парадоксу».');
        if (heardThrough < state.log.length) state.pendingAdvance = 'trial';
        else startTrial();
        break;
      case 'node': {
        if (state.screen !== 'game' || state.step !== 0) break;
        const current = state.order.at(-1) ?? 'start';
        if (value === current) break;
        const index = state.order.indexOf(value);
        state.notice = '';
        if (value === 'start' || index >= 0) {
          state.order.length = index + 1;
        } else if (current !== 'end' && adjacent(current, value)) {
          state.order.push(value);
          if (value === 'E' && state.order[1] === 'B') {
            state.notice = 'Узел E не отвечает. Вернитесь к развилке B.';
            speak('Дайл', 'Агент {позывной}, тут тупик. От E дальше кабель не проложили.');
          }
        } else state.notice = 'Выберите соседний узел по пунктирной линии.';
        break;
      }
      case 'signal-hint':
        if (state.screen === 'game' && state.step === 0) {
          const path = state.order.join('/');
          speak('Дайл', toPlayer(signalHint(state.order, state.inspected.has(path))), 'Инкогнито', false, 'hint');
          state.inspected.add(path);
        }
        break;
      case 'unroute':state.order.pop();state.notice='';break;
      case 'reset':
        state.order = state.step === 1 && state.phase ? [...restoredRun] : [];
        state.notice = '';
        break;
      case 'order':
        if (state.screen === 'game' && state.step === 1 && !state.phase && firstRun.includes(value) && !state.order.includes(value)) {
          state.order.push(value);
          state.notice = '';
        }
        break;
      case 'undo-order':
        if (state.step === 1 && !state.phase) {
          state.order.pop();
          state.notice = '';
        }
        break;
      case 'move-order': {
        if (state.step !== 1) break;
        const from = state.order.indexOf(field);
        const to = value === 'up' ? from - 1 : value === 'down' ? from + 1 : value;
        if (from < 0 || !Number.isInteger(to) || to < 0 || to >= state.order.length) break;
        state.order.splice(from, 1);
        state.order.splice(to, 0, field);
        state.notice = '';
        break;
      }
      case 'station-hint': {
        const tip = stationHint(state, value);
        if (tip) {
          const same = state.lastHint === tip;
          const answer = same ? stationHint(state, value, true) : tip;
          state.lastHint = tip;
          speak('Дайл', toPlayer(answer), 'Инкогнито', false, 'hint');
        }
        break;
      }
      case 'open-safe':
        if (state.screen === 'game' && state.step === 4 && state.phase === 0) {
          state.phase = 1;
          system('Замок открыт. Ошибка привода лотка ПЛ-2.');
          speak('Дайл','Лоток дёрнулся и встал. Вижу треснувшую шестерню. До носителя рукой не достать.');
          player('Агент Дайл, нужен сменный привод. Где тут берут запчасти?');
          speak('Дайл','На внутреннем складе «Деловой колбасы». Пневмопочта доставит деталь прямо на пост № 3, он рядом с сейфом.');
          speak('Хома','Агент {позывной}, на счёте поста № 3 осталось ' + money(allowance) + ' на аварийный ремонт. Доставку оплатят с того же счёта.');
        }
        break;
      case 'catalog':
        if (state.screen === 'game' && state.step === 4 && state.phase === 1) state.phase = 2;
        break;
      case 'toolbox':
        if (state.screen === 'game' && state.step === 5 && !state.phase) state.phase = 1;
        break;
      case 'books':
        if (state.screen === 'game' && state.step === 6 && !state.phase) {
          state.phase = 1;
          speak('Дайл','Камера в старой мастерской смотрела на стенд сверху. На записи можно разглядеть нашивку дежурного.');
          speak('Дайл','Агент {позывной}, начнём с первого тома. Сверьте номер дела и дату на странице.');
          explain(6, 'continuation');
        }
        break;
      case 'pick':
        state.values.pick = value;
        state.notice = '';
        break;
      case 'book':
        if (state.step === 6 && state.phase && ['a','b','c'].includes(value)) {
          state.values.pick=value;
          state.inspected.add(value);
          state.notice='';
        }
        break;
      case 'lift-label':
        if (state.step === 6 && state.values.pick === 'a' && !state.values.lifted) {
          state.values.lifted = 'yes';
          state.notice = '';
          speak('Дайл','Агент {позывной}, под наклейкой другой номер. Вот вам и бумажная резервная копия. Поищем наш том.');
        }
        break;
      case 'local-control':
        if (state.step === 7 && state.phase === 1 && !state.values.local) {
          state.values.local = true;
          state.notice = '';
          system('Ручное управление. Внешняя перемотка отключена.');
        }
        break;
      case 'seek-tape':
        if (state.screen === 'game' && state.step === 7 && state.phase === 1 && state.values.local &&
            Number.isInteger(value) && value >= 0 && value <= endMinute) {
          state.values.minute = value;
          state.notice = '';
        }
        break;
      case 'place-reel':
        if (state.step === 7 && Number.isInteger(value)) placeReel(state,field,value);
        break;
      case 'open-report':
        if (state.screen === 'game' && state.step === 7 && state.phase === 2) next();
        break;
      case 'call-reader':
        if (state.screen === 'game' && state.step === 8 && state.phase === 1) next();
        break;
      case 'evidence':
        if (state.step === 8 && !state.phase && (field === 'claim' ? report : field === 'proof' ? journal : []).some(item => item.id === value)) {
          state.values[field] = value;
          state.notice = '';
        }
        break;
      case 'swap-plan': {
        if (state.screen !== 'game' || state.step !== 10 || !Array.isArray(value) || value.length !== 2) break;
        const lane = agenda.findIndex(l => l.agent === field);
        if (lane < 0 || !value.every(i => Number.isInteger(i) && i >= 0 && i < planTimes.length)) break;
        const [from,to] = value.map(i => field + ' ' + planTimes[i]);
        for (const [i, time] of planTimes.entries()) state.values[field+' '+time] ??= planStart[lane][i];
        [state.values[from],state.values[to]] = [state.values[to],state.values[from]];
        state.notice = '';
        break;
      }
      case 'invoice': {
        if (state.step !== 4 || state.phase !== 2) break;
        const lot = lots.find(item => item.id === state.values.pick);
        if (!lot || state.inspected.has(lot.id)) break;
        state.inspected.add(lot.id);
        if (lot.id === 'b') player('Агент Дайл, двести восемьдесят рублей за доставку в подвал? Они через крышу везут?');
        state.notice = '';
        break;
      }
      case 'remind-flip':
        if (state.screen === 'game' && state.step === 5 && state.phase === 1 && state.values.pick &&
            !state.inspected.size && !state.values.flipPrompt) {
          state.values.flipPrompt = true;
          speak('Дайл','Агент {позывной}, защёлки с обратной стороны. Нажмите «Повернуть», я их покажу.');
        }
        break;
      case 'flip': {
        if (state.step !== 5 || state.phase !== 1) break;
        const part = parts.find(item => item.id === state.values.pick);
        if (!part) break;
        state.notice = '';
        state.values[part.id] = !state.values[part.id];
        if (!state.inspected.has(part.id)) {
          state.inspected.add(part.id);
          speak('Дайл',part.clips === 1 ? 'Поворачиваю. Здесь одна защёлка.' : 'Поворачиваю. Вижу две защёлки.');
        }
        break;
      }
      case 'check':
        if (state.screen === 'game') check();
        break;
      case 'activate':
        if (state.screen !== 'result') break;
        if (talking) state.pendingAdvance = 'unpack';
        else activateProtocol();
        break;
      case 'dialog':
        if (state.screen !== 'unpack' || state.finalLine >= data.final.length) break;
        state.finalLine++;
        if (state.finalLine < data.final.length) finalDialogue();
        break;
      case 'open-attachment':
        if (state.screen === 'unpack' && state.finalLine === data.final.length) state.screen = 'birthday';
        break;
    }
  // Keep the correction on the panel without adding it to the conversation.
  if (talking && state.notice && (action === 'check' || action === 'node')) state.log.length = current.log.length;
  return state;
}
