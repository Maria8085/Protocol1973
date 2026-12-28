import { Button } from './ui.jsx';
import './dail-hint.css';

export default function DailHint({ value, className = '', disabled = false }) {
  return <Button className={'dail-hint ' + className} action="station-hint" value={value}
    disabled={disabled} title="Спросить агента Дайл" aria-label="Спросить агента Дайл">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 17c0-3.8-3.7-4.1-3.7-8.5a6.7 6.7 0 1 1 13.4 0c0 4.4-3.7 4.7-3.7 8.5zM9.5 20h5M11 22.5h2M12 17v-6l-2.2-2m2.2 2 2.2-2"/>
    </svg>
  </Button>;
}
