import typingSound from '../art/audio/typing.mp3';

import { getVolume, subscribeVolume } from './volume.js';

let context;
let masterVolume;
let enabled = true;
let keyBuffer;
let keyLoading;
let keyVolume;
let papers = [];
let paperIndex = 0;

function makeEffect(duration, render) {
  const buffer = context.createBuffer(1, Math.ceil(duration * context.sampleRate), context.sampleRate);
  const data = buffer.getChannelData(0);
  let low = 0;
  for (let i = 0; i < data.length; i++) {
    const noise = Math.random() * 2 - 1;
    low += (noise - low) * .16;
    const time = i / context.sampleRate;
    const edge = Math.min(1, time / .0015, Math.max(0, duration - time) / .008);
    data[i] = render(time, noise, low) * edge;
  }
  return buffer;
}

export function gameAudioBus() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  try {
    if (!context) {
      context = new AudioContext();
      masterVolume = context.createGain();
      const applyVolume = () => { masterVolume.gain.value = enabled ? getVolume() / 100 : 0; };
      applyVolume();
      subscribeVolume(applyVolume);
      masterVolume.connect(context.destination);
    }
    if (context.state === 'suspended') void context.resume().catch(() => {});
    return masterVolume;
  } catch {
    return null;
  }
}

export async function enableInterfaceSounds() {
  if (!gameAudioBus()) return false;
  try {
    keyLoading ??= fetch(typingSound)
      .then(response => response.arrayBuffer())
      .then(bytes => context.decodeAudioData(bytes))
      .then(buffer => {
        keyBuffer = buffer;
        keyVolume = context.createGain();
        keyVolume.gain.value = .18;
        keyVolume.connect(masterVolume);
      })
      .catch(() => { keyLoading = undefined; });
    await Promise.all([context.resume(), keyLoading]);
    return context.state === 'running';
  } catch {
    return false;
  }
}

export function setInterfaceSoundsEnabled(value) {
  enabled = value;
  if (masterVolume) masterVolume.gain.value = value ? getVolume() / 100 : 0;
}

function play(buffer, destination = masterVolume) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(destination);
  source.start();
}

export function playKey() {
  if (enabled && context?.state === 'running' && keyBuffer) play(keyBuffer, keyVolume);
}

export function playPaper() {
  if (!enabled || context?.state !== 'running') return;
  if (!papers.length) {
    papers = [0, 1, 2].map(variation => makeEffect(.15, (time, noise, low) => {
      const rustle = Math.sin(Math.PI * Math.min(1, time / (.092 + variation * .006))) ** 2;
      const pinTime = Math.max(0, time - .073 - variation * .006);
      const pin = Math.min(1, pinTime * 480) * Math.exp(-pinTime * 95);
      return .042 * (low + .36 * (noise - low)) * rustle + .11 * low * pin;
    }));
  }
  play(papers[paperIndex++ % papers.length]);
}
