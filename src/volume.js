let volume = 100;
const listeners = new Set();

export const getVolume = () => volume;

export function subscribeVolume(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setVolume(value) {
  if (!Number.isFinite(value)) return;
  volume = Math.min(100, Math.max(0, Math.round(value)));
  listeners.forEach(listener => listener());
}

export function bindMediaVolume(media, trim = 1) {
  if (!media) return;
  const apply = () => { media.volume = trim * getVolume() / 100; };
  apply();
  return subscribeVolume(apply);
}
