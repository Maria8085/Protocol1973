// Координаты двух совпадающих кадров 1774 × 887. Рисуем только верхнюю часть.
// Кадр и люди неподвижны. В окне две отдельные стеклянные секции без рам и дивана.
const width = 1774;
const height = 432;
const bulbs = [
  [39,105], [98,109], [135,78], [154,59], [200,48], [243,53], [273,13], [299,70],
  [253,86], [261,137], [222,164], [192,136], [370,95], [33,182], [265,180],
  [164,246], [186,257], [100,227], [124,308], [109,350], [147,356], [208,317], [281,304],
];
const tau = Math.PI * 2;

function light(ctx, x, y, radius, color, strength) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, 'rgba(' + color + ',' + strength + ')');
  gradient.addColorStop(.24, 'rgba(' + color + ',' + strength * .57 + ')');
  gradient.addColorStop(1, 'rgba(' + color + ',0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function sparkle(ctx, x, y, radius, angle = 0) {
  if (radius < 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  light(ctx, 0, 0, radius * 1.4, '255,180,69', .65);
  ctx.scale(radius * .77, radius);
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.quadraticCurveTo(.065, -.06, 1, 0);
  ctx.quadraticCurveTo(.065, .06, 0, 1);
  ctx.quadraticCurveTo(-.065, .06, -1, 0);
  ctx.quadraticCurveTo(-.065, -.06, 0, -1);
  ctx.fillStyle = '#fffbe3';
  ctx.fill();
  ctx.restore();
}

function garland(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  bulbs.forEach(([x, y], i) => {
    const pulse = (.5 + .5 * Math.sin(t * (1.45 + i % 4 * .42) + i * 7.7)) ** 3;
    light(ctx, x, y, 19 + 14 * pulse, '255,161,39', .13 + .47 * pulse);
    light(ctx, x, y, 7, '255,235,150', .2 + .75 * pulse);
    if (i % 5 === 1) sparkle(ctx, x, y, 13 * pulse, .25);
  });
  // Блик на меньшем верхнем шаре.
  const gleam = (.5 + .5 * Math.cos(t * 1.15 + 3.2)) ** 7;
  light(ctx, 416, 106, 37, '255,200,101', .28 * gleam);
  sparkle(ctx, 431, 85, 15 * gleam, .3);
  ctx.restore();
}

// Начальные координаты не зависят друг от друга. Параметры сохраняются между кадрами.
function makeSnow() {
  return Array.from({ length: 142 }, () => {
    const depth = Math.random();
    return {
      x: Math.random() * 680, y: Math.random() * 400,
      depth, radius: 2 + 5.8 * depth ** 2 + Math.random() * 1.7,
      fall: 9 + 17 * depth + Math.random() * 13,
      drift: 1 + Math.random() * 5,
      sway: 3 + Math.random() * 9, rate: .45 + Math.random() * .85,
      phase: Math.random() * tau, offset: Math.random() * tau,
    };
  });
}

function snowfall(ctx, glass, t, flakes) {
  ctx.save();
  ctx.clip(glass);
  for (const f of flakes) {
    // Порыв проходит через разные слои с небольшой задержкой.
    const wind = t - 1.4 * f.depth;
    const gust = 21 * Math.sin(.47 * wind) + 8 * Math.sin(1.03 * wind);
    const flutter = t * f.rate + f.phase;
    const x = 1175 + (f.x + f.drift * t) % 680
      + (.35 + .85 * f.depth) * gust + f.sway * Math.sin(flutter)
      + 4 * Math.sin(.71 * t + f.offset);
    const y = (f.y + f.fall * t) % 400 - 24 + 2.8 * Math.cos(flutter);
    if (x < 1240 || x > 1790 || (x > 1660 && x < 1710) || y > 350) continue;
    const alpha = .58 + .28 * f.depth + .1 * Math.sin(flutter + f.offset);
    light(ctx, x, y, f.radius, '249,253,255', alpha);
  }
  ctx.restore();
}

function ornament(ctx, image, t, hover, motion) {
  // Качание затухает после двух коротких толчков. Шар качается вокруг крепления.
  const phase = motion ? (t + 3.75) % 4.8 : 3.75;
  const swing = Math.sin(phase * 14) * Math.exp(-1.9 * phase);
  const gleam = (.5 + .5 * Math.cos(t * 2.5)) ** 2;
  const glow = .42 + .36 * gleam + .22 * hover;
  const radius = 49 + hover * 1.5;
  ctx.save();
  ctx.translate(244, 162);
  ctx.rotate(.106 * swing);
  ctx.translate(-2, 86);
  light(ctx, 0, 0, 84 + 24 * glow, '255,169,17', glow * .85);
  ctx.fillStyle = '#b4843b';
  ctx.fillRect(-6, -55, 12, 14);
  ctx.fillStyle = '#ffedb9';
  ctx.fillRect(-3, -54, 4, 10);
  ctx.fillRect(-8, -50, 16, 3);

  // Используем фактуру исходной стеклянной игрушки с каждого из двух кадров.
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, tau);
  ctx.save();
  ctx.clip();
  ctx.drawImage(image, 202, 208, 80, 80, -radius, -radius, radius * 2, radius * 2);
  ctx.globalCompositeOperation = 'lighter';
  light(ctx, 0, 6, 70, '255,143,12', .22 + glow * .32);
  const rim = ctx.createRadialGradient(0, 0, radius * .62, 0, 0, radius);
  rim.addColorStop(0, '#ffb03000');
  rim.addColorStop(.83, '#ffb33357');
  rim.addColorStop(1, '#ffdf8caa');
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffeba6';
  ctx.lineWidth = 1.25;
  ctx.stroke();
  const a = -1.02 + .35 * Math.sin(t * 1.8);
  ctx.beginPath();
  ctx.arc(0, 0, radius - 4, a - .24, a + .17);
  ctx.strokeStyle = '#fffbd5';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  sparkle(ctx, 35 * Math.cos(a), 35 * Math.sin(a), 12 + glow * 18, .16 + .22 * swing);
  sparkle(ctx, -24, 30, 5 + 9 * (1 - gleam), -.18);
  sparkle(ctx, -55, -16, 10 * gleam + hover * 7, -.1);
  sparkle(ctx, 52, 18, 12 * (1 - gleam) + hover * 6, .16);
  ctx.restore();
}

export function animatePortrait(canvas, family, agents, button) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const flakes = makeSnow();
  const glass = new Path2D('M1256 0H1645V322L1340 317Q1306 297 1256 297Z M1727 0H1774V338H1727Z');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame, last, t = 0, hover = 0;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const photo = button.getAttribute('aria-pressed') === 'true' ? agents : family;
    if (!photo.naturalWidth) return;
    if (!reduced.matches) snowfall(ctx, glass, t, flakes);
    garland(ctx, t);
    ornament(ctx, photo, t, hover, !reduced.matches);
  }

  function tick(now) {
    if (now - last >= 1000 / 40) {
      t += Math.min(.09, (now - last) / 1000);
      last = now;
      hover += (Number(button.matches(':hover, :focus-visible')) - hover) * .28;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    draw();
    last = performance.now();
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const scale = Math.min(1.5, (canvas.clientWidth * window.devicePixelRatio || width) / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    draw();
  }

  const size = new ResizeObserver(resize);
  size.observe(canvas);
  // При отключённом движении подсветка шара и переключение остаются доступными.
  const changed = new MutationObserver(draw);
  changed.observe(button, { attributes: true, attributeFilter: ['aria-pressed'] });
  reduced.addEventListener('change', start);
  document.addEventListener('visibilitychange', start);
  family.addEventListener('load', draw);
  agents.addEventListener('load', draw);
  resize();
  start();
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    changed.disconnect();
    reduced.removeEventListener('change', start);
    document.removeEventListener('visibilitychange', start);
    family.removeEventListener('load', draw);
    agents.removeEventListener('load', draw);
  };
}
