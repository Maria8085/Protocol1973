import { readFileSync, writeFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const story = read('project-notes/STORY.md');
const dossierText = read('project-notes/GAMEPLAY.md').split('## Тексты файлов досье Объекта 001')[1];
const records = [...dossierText.matchAll(/^### \d{2}\.\d (.+)\n\n([^\n]+)\n\n\*\*На полях · агент Хома\.\*\* ([^\n]+)/gm)]
  .map(([, title, body, note]) => ({ title, body, note }));

const dossier = records.map(({ title, body }) => ({ title, body }));
const homaNotes = records.map(record => record.note);

const marker = '> **Система** — Идёт распаковка «Протокола 1973»';
const start = story.indexOf(marker);
const end = story.indexOf('Уже запущенное игроком поздравление', start);
const final = story.slice(start, end).split('\n').flatMap(line => {
  const match = line.match(/^> \*\*(.+?)\*\* — (.+?)\s*$/);
  return match ? [[match[1], match[2]]] : [];
});
const greeting = story.split('### Поздравление для записи')[1].trim().split(/\n\n+/);

if (dossier.length !== 10 || start < 0 || end <= start || final.length < 15 || greeting.length < 4) {
  throw new Error('В источниках не найдено полное досье или финальная сцена.');
}

writeFileSync(new URL('../src/story-data.json', import.meta.url),
  JSON.stringify({ dossier, homaNotes, final, greeting }, null, 2) + '\n');
