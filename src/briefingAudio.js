import { bindMediaVolume, getVolume } from './volume.js';
// В аудио всегда звучит «Агент». Позывной подставляется только при выводе текста.
export function briefingCues({ recordingStart, opening, choices, assignment }) {
  function sequence(section, lines, after) {
    return lines.reduceRight((next, line, index) => ({
      id: section + '-' + String(index + 1).padStart(2, '0'),
      line, next,
      stage: section === 'opening' ? index : opening.length,
      showPlan: section === 'assignment',
    }), after);
  }

  const system = {
    id: 'system', line: ['Система', recordingStart], stage: 0,
    next: sequence('opening', opening, null),
  };
  const questions = new Map();
  for (const [id, , answer, speaker = 'Хома'] of choices) {
    questions.set(id, {
      id: 'question-' + id, choice: id,
      next: id === 'access' ? sequence('assignment', assignment, 'arrival')
        : { id: 'answer-' + id, line: [speaker, answer], next: null },
    });
  }
  return { system, questions };
}

let voicePlayer;

// Первый щелчок разрешает этому же проигрывателю озвучивать последующие реплики.
export function primeBriefingVoice(clickSound) {
  voicePlayer ??= new Audio();
  voicePlayer.src = clickSound;
  voicePlayer.volume = .18 * getVolume() / 100;
  void voicePlayer.play().catch(() => {});
}

// Смена кадра отменяет и загрузку, и отложенные события предыдущей реплики.
export function playBriefingVoice(url, onFinish) {
  let audio, releaseVolume;
  let active = true;
  function stop() {
    if (!active) return;
    active = false;
    if (!audio) return;
    audio.onended = audio.onerror = audio.onplaying = audio.onwaiting = null;
    releaseVolume?.();
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  function finish() {
    if (!active) return;
    stop();
    onFinish();
  }

  // StrictMode может сразу отменить первое подключение эффекта.
  queueMicrotask(() => {
    if (!active) return;
    if (!url) return finish();
    try {
      audio = voicePlayer ?? new Audio();
      audio.src = url;
      releaseVolume = bindMediaVolume(audio, .9);
      audio.onended = audio.onerror = finish;
      audio.play().catch(finish);
    } catch {
      finish();
    }
  });
  return stop;
}
