export const speed = 30;
export const duration = 8*60/speed;
// Вторая кассета начинается через две минуты после старта сеанса в 23:58.
export const secondReelTime = minute => (2 + minute) * 60 / speed;
export const evidenceTime = secondReelTime(3);

export function timecode(seconds) {
  const offset = Math.floor(seconds * speed) - 120;
  const time = (offset + 86400) % 86400;
  const two = n => String(n).padStart(2, '0');
  return {
    day: offset < 0 ? '30.12.25' : '31.12.25',
    clock: [Math.floor(time/3600), Math.floor(time/60)%60, time%60].map(two).join(':'),
  };
}

// A single playhead drives the picture, status display and captions, including when seeking backwards.
export function repairFrame(t) {
  function ease(from, to) {
    const k = Math.max(0, Math.min(1, (t-from)/(to-from)));
    return k*k*(3-2*k);
  }
  const removal = ease(2.85,4.55);
  const oldLift = ease(2.4,2.95)-ease(4.5,4.95);
  const insertion = ease(7.5,9.85);
  const newLift = ease(7.05,7.6)-ease(9.8,10.25);
  const start = 11.25;
  const spin = Math.max(0,t-start);
  const running = t>=start;
  const passed = t>=duration;
  const caption = passed ? 'В 00:06 стенд прошёл испытание.'
    : running ? 'Вентилятор вращается. Стенд снова работает.'
    : t>=10.45 ? 'Мастер нажимает кнопку запуска.'
    : t>=8.85 ? 'На рукаве мастера виден номер 001.'
    : t>=7.05 ? 'Мастер ставит запасной вентилятор.'
    : t>=4.95 ? 'Старый вентилятор отложен в сторону.'
    : t>=2.4 ? 'Мастер снимает неисправный вентилятор.'
    : 'Стенд отключился из-за перегрева.';
  return {
    removal, oldLift, insertion, newLift, running, passed, caption,
    leftReach: ease(1.05,2.4)-ease(4.95,6.1),
    rightReach: ease(5.8,7.05)-ease(11.6,12.85),
    toSwitch: ease(10.25,11.22),
    pressure: ease(11.1,start)-ease(11.52,11.7),
    // Accelerate smoothly, then hold a steady speed under the camera shutter.
    angle: spin<1 ? spin*spin*95 : 95+190*(spin-1),
  };
}
