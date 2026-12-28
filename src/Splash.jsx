import { useEffect, useState } from 'react';
import { useGame } from './ui.jsx';
import { enableInterfaceSounds, playKey } from './interfaceSounds.js';

import { primeBriefingVoice } from './briefingAudio.js';
import { warmOpeningScore } from './score.js';
import typingSound from '../art/audio/typing.mp3';

const word = 'ПРОТОКОЛ';
const digits = '1973';
const glyphs = 'БГДЖЗКМНСТФХЦЧШ';
const fullTitle = word + ' ' + digits;
const prompt = 'Нажмите, чтобы начать';
const frames = [{ text: '', hold: 180 }];

export function MissionTitle({ text = fullTitle }) {
  return <span className="splash-title">
    <span className="splash-width" aria-hidden="true">{fullTitle}</span>
    <span className="splash-text" aria-hidden="true">{text}</span>
  </span>;
}

for (let letter = 0; letter < word.length; letter++) {
  const prefix = word.slice(0, letter);
  for (let turn = 0; turn < 4; turn++) {
    frames.push({ text: prefix + glyphs[(letter * 4 + turn * 3) % glyphs.length], hold: 84 });
  }
  frames.push({ text: word.slice(0, letter + 1), hold: letter === word.length - 1 ? 570 : 78, typed: true });
}
for (let digit = 1; digit <= digits.length; digit++) {
  frames.push({ text: word + ' ' + digits.slice(0, digit), hold: digit === digits.length ? 1050 : 780, typed: true });
}

export default function Splash() {
  const { dispatch, soundEnabled } = useGame();
  const [fontReady, setFontReady] = useState(false);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [phase, setPhase] = useState('prompt');
  const [frameIndex, setFrameIndex] = useState(() =>
    reduced ? frames.length - 1 : 0
  );
  const frame = frames[frameIndex];
  const ready = fontReady && frameIndex === frames.length - 1;

  useEffect(() => {
    let active = true;
    document.fonts.load('600 1em Comfortaa', fullTitle + prompt.toUpperCase()).catch(() => {}).then(() => {
      if (active) setFontReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (phase !== 'title' || !fontReady || ready) return;
    const timer = window.setTimeout(() => {
      if (frames[frameIndex + 1].typed) playKey();
      setFrameIndex(frameIndex + 1);
    }, frame.hold);
    return () => window.clearTimeout(timer);
  }, [phase, fontReady, ready, frameIndex, frame.hold]);

  function startOrSkip() {
    if (phase === 'prompt') {
      if (soundEnabled) {
        void enableInterfaceSounds();
        primeBriefingVoice(typingSound);
        warmOpeningScore();
      }
      setPhase('fade');
    } else if (phase === 'title' && ready) {
      dispatch({ action: 'start' });
    } else if (phase === 'title') {
      setFrameIndex(frames.length - 1);
    }
  }

  return (
    <button type="button" className="splash splash-skip"
      aria-label={phase === 'title' ? 'Протокол 1973. Начать миссию' : prompt} aria-describedby={phase === 'prompt' && fontReady ? 'fullscreen-hint' : undefined} onClick={startOrSkip}>
      {phase === 'title' ? <>
        <MissionTitle text={frame.text} />
        {ready && <span className="splash-start">Начать миссию</span>}
      </> : fontReady && <span className={phase === 'fade' ? 'splash-prompt splash-prompt--fading' : 'splash-prompt'}
        onAnimationEnd={() => setPhase('title')}>
          <span>{prompt}</span>
          <span id="fullscreen-hint" className="fullscreen-hint">Для полного погружения нажмите <kbd>F11</kbd> <span>(Windows)</span></span>
        </span>}
    </button>
  );
}
