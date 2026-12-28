// Волну считаем только для личной записи, по среднеквадратичному уровню сигнала.
export function waveform(samples) {
  const values = Array.from({ length: 84 }, (_, i) => {
    const start = Math.floor(samples.length * i / 84);
    const end = Math.floor(samples.length * (i + 1) / 84);
    let sum = 0;
    for (let k = start; k < end; k++) sum += samples[k] ** 2;
    return Math.sqrt(sum / Math.max(1, end - start));
  });
  const peak = Math.max(.001, ...values);
  return values.map((value, i) => {
    const half = Math.round(1 + 12 * value / peak);
    return 'M' + (i*5 + 2.5) + ' ' + (15-half) + 'v' + (2*half);
  }).join(' ');
}

export function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return String(minutes).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
