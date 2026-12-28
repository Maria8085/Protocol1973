import { useEffect, useRef } from 'react';
import { gameAudioBus } from './interfaceSounds.js';
import channel from '../art/audio/score/channel.mp3';
import trace from '../art/audio/score/trace.mp3';
import home from '../art/audio/score/home.mp3';

// Arrival contains its own scored mix, including the four-second lead-in.
function theme(screen) {
  switch (screen) {
    case 'auth':
    case 'brief': return channel;
    case 'title':
    case 'arrival': return null;
    case 'birthday': return home;
    default: return trace;
  }
}

const decoded = new Map();
function load(ctx, url) {
  if (!decoded.has(url)) {
    const pending = fetch(url).then(response => {
      if (!response.ok) throw new Error('Music HTTP ' + response.status);
      return response.arrayBuffer();
    }).then(data => ctx.decodeAudioData(data));
    decoded.set(url, pending);
    pending.catch(() => decoded.delete(url));
  }
  return decoded.get(url);
}

export function warmOpeningScore() {
  const bus = gameAudioBus();
  if (bus) void load(bus.context, channel).catch(() => {});
}

function ramp(gain, time, target, seconds) {
  gain.cancelScheduledValues(time);
  gain.setValueAtTime(gain.value, time);
  gain.linearRampToValueAtTime(target, time + seconds);
}

export function useScore(screen) {
  const url = theme(screen);
  const current = useRef(null);
  const isBrief = screen === 'brief';
  useEffect(() => {
    if (!url) return;
    const bus = gameAudioBus();
    if (!bus) return;
    const ctx = bus.context;
    const gain = ctx.createGain();
    let source;
    let active = true;
    const track = { gain, brief: false };
    current.current = track;
    load(ctx, url).then(buffer => {
      if (!active) return;
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      gain.connect(bus);
      const now = ctx.currentTime;
      const level = url === trace ? .50 : url === home ? .32 : .24 * (track.brief ? 1 : .63);
      gain.gain.setValueAtTime(url === channel ? .024 : 0, now);
      gain.gain.linearRampToValueAtTime(level, now + (url === channel ? 2.5 : .85));
      source.start(now);
    }).catch(error => console.warn('Не удалось включить музыку', error));
    return () => {
      active = false;
      current.current = null;
      if (!source) return;
      const now = ctx.currentTime;
      ramp(gain.gain, now, 0, .24);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.stop(now + .25);
    };
  }, [url]);

  // Keep the playhead running across the callsign and briefing screens.
  useEffect(() => {
    const track = current.current;
    if (url !== channel || !track) return;
    if (track.brief === isBrief) return;
    track.brief = isBrief;
    ramp(track.gain.gain, track.gain.context.currentTime, isBrief ? .24 : .24 * .63, 3);
  }, [isBrief, url]);
}
