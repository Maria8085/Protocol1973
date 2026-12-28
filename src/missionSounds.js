import { useEffect, useRef } from 'react';
import { gameAudioBus } from './interfaceSounds.js';
import { missionCue } from './missionCue.js';
import hijack from '../art/audio/effects/hijack.mp3';
import off from '../art/audio/effects/power-off.mp3';
import on from '../art/audio/effects/power-on.mp3';
import jam from '../art/audio/effects/jam.mp3';
import open from '../art/audio/effects/open.mp3';
import tape from '../art/audio/effects/tape.mp3';
import link from '../art/audio/effects/link.mp3';

const clips = { hijack, off, on, jam, open, tape, link };
const cache = new Map();
const playing = new Set();
let generation = 0;

function load(key, ctx) {
  if (!cache.has(key)) {
    const request = fetch(clips[key]).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.arrayBuffer();
    }).then(bytes => ctx.decodeAudioData(bytes));
    cache.set(key, request);
    request.catch(error => {
      cache.delete(key);
      console.warn('Не удалось загрузить эффект', key, error);
    });
  }
  return cache.get(key);
}

export async function playEffect(key) {
  const bus = gameAudioBus();
  if (!bus || !bus.gain.value) return;
  const ctx = bus.context;
  const ticket = generation;
  const buffer = await load(key, ctx).catch(() => null);
  if (!buffer || ticket !== generation || !bus.gain.value) return;
  const source = ctx.createBufferSource();
  const trim = ctx.createGain();
  trim.gain.value = key === 'hijack' ? .38 : 1;
  source.buffer = buffer;
  source.connect(trim);
  trim.connect(bus);
  playing.add(source);
  source.onended = () => {
    playing.delete(source);
    source.disconnect();
    trim.disconnect();
  };
  source.start();
}

function stopEffects() {
  generation++;
  for (const source of playing) source.stop();
  playing.clear();
}

export function useMissionSounds(state, enabled, interferenceKey) {
  const previous = useRef(state);
  const lastInterference = useRef(null);
  const inMission = state.screen === 'game';
  useEffect(() => {
    if (!inMission || !enabled) return;
    const bus = gameAudioBus();
    if (bus) for (const key of Object.keys(clips)) load(key, bus.context);
    return stopEffects;
  }, [inMission, enabled, state.jumpCount]);
  useEffect(() => {
    const cue = missionCue(previous.current, state);
    if (previous.current.jumpCount !== state.jumpCount) lastInterference.current = interferenceKey;
    if (interferenceKey != null && interferenceKey !== lastInterference.current) {
      lastInterference.current = interferenceKey;
      if (enabled) playEffect('hijack');
    }
    previous.current = state;
    if (enabled && cue) playEffect(cue);
  }, [state, enabled, interferenceKey]);
}
