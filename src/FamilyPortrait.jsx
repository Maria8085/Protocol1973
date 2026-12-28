import { useEffect, useRef } from 'react';
import familyImage from '../art/family-hug-cat-v17.webp';
import agentImage from '../art/family-agents.webp';
import { animatePortrait } from './winterScene.js';

export function FamilyPortrait({ active, secret, onChange }) {
  const effects = useRef(null);
  const family = useRef(null);
  const agents = useRef(null);
  const bauble = useRef(null);

  useEffect(() => {
    if (!active) return;
    return animatePortrait(effects.current, family.current, agents.current, bauble.current);
  }, [active]);

  return <div className="family-portrait" data-secret={secret}>
    <img ref={family} className="birthday-photo" src={familyImage} draggable="false" aria-hidden={secret}
      alt="Маша, папа, Ксюня и мама обнимаются у ёлки. Рядом на пледе кошка." />
    <img ref={agents} className="birthday-agents" src={agentImage} draggable="false" aria-hidden={!secret}
      alt="Секретное фото. На том же диване папа в окружении агентов Хомы, Дайла и Паука. Кошка осталась на пледе." />
    <canvas className="portrait-light" ref={effects} aria-hidden="true" />
    <button className="portrait-bauble" type="button" ref={bauble} aria-pressed={secret}
      aria-label={secret ? 'Вернуть семейное фото' : 'Открыть секретное фото'}
      title={secret ? 'Вернуть семейное фото' : undefined}
      onClick={() => onChange(!secret)} />
  </div>;
}
