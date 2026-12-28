import { randomUUID } from 'node:crypto';
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const route = '/__briefing/takes/';
const ids = [
  'system', 'opening-01', 'opening-02', 'opening-03', 'opening-04', 'opening-05',
  'opening-06', 'opening-07', 'opening-08', 'opening-09', 'question-intel', 'answer-intel',
  'question-name', 'answer-name', 'question-access', 'assignment-01', 'assignment-02',
  'assignment-03', 'assignment-04',
];
const hosts = new Set(['127.0.0.1:5173', 'localhost:5173']);
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const bytesPerSecond = 24000 * 2;
const limit = 44 + 90.1 * bytesPerSecond;

function isMonoWav(wav) {
  const size = wav.length - 44;
  return size >= bytesPerSecond / 4 && size % 2 === 0 &&
    wav.toString('latin1', 0, 4) === 'RIFF' && wav.readUInt32LE(4) === size + 36 &&
    wav.toString('latin1', 8, 16) === 'WAVEfmt ' && wav.readUInt32LE(16) === 16 &&
    wav.readUInt16LE(20) === 1 && wav.readUInt16LE(22) === 1 &&
    wav.readUInt32LE(24) === 24000 && wav.readUInt32LE(28) === bytesPerSecond &&
    wav.readUInt16LE(32) === 2 && wav.readUInt16LE(34) === 16 &&
    wav.toString('latin1', 36, 40) === 'data' && wav.readUInt32LE(40) === size;
}

export function briefingTakes() {
  return {
    name: 'local-briefing-takes',
    apply: 'serve',
    configureServer(server) {
      const dir = path.join(os.homedir(), 'Documents', 'ChatGPT', 'протокол 1973', 'Дубли брифинга');
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith(route)) return next();
        function reply(code, body = { saved: false }) {
          res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify(body));
        }
        const h = req.headers;
        const localOrigin = h.origin === 'http://' + h.host;
        if (!hosts.has(h.host) || !loopback.has(req.socket.remoteAddress) ||
            (h.origin !== undefined && !localOrigin) ||
            (h['sec-fetch-site'] !== undefined && h['sec-fetch-site'] !== 'same-origin')) return reply(403);
        const id = req.url.slice(route.length);
        if (id === 'status' && req.method === 'GET') return reply(200, { available: true });
        if (req.method !== 'POST') return reply(405);
        if (!localOrigin || h['x-briefing-take'] !== '1') return reply(403);
        const index = ids.indexOf(id);
        if (index < 0) return reply(404);
        if (h['content-type'] !== 'audio/wav' || h['content-encoding']) return reply(415);
        const length = Number(h['content-length'] ?? limit);
        if (!Number.isSafeInteger(length) || length < 0 || length > limit) return reply(413);
        try {
          const data = Buffer.allocUnsafe(length);
          let used = 0;
          for await (const chunk of req.iterator({ destroyOnReturn: false })) {
            if (used + chunk.length > length) {
              req.resume();
              return reply(413);
            }
            used += chunk.copy(data, used);
          }
          const wav = data.subarray(0, used);
          if ((h['content-length'] && used !== length) || !isMonoWav(wav)) return reply(400);
          const time = new Date().toISOString().replaceAll(':', '-');
          const file = [String(index + 1).padStart(2, '0'), id, time, randomUUID()].join('-') + '.wav';
          await mkdir(dir, { recursive: true });
          if (path.relative(dir, await realpath(dir))) return reply(500);
          await writeFile(path.join(dir, file), wav, { flag: 'wx', mode: 0o600 });
          reply(200, { saved: true, file });
        } catch {
          reply(500);
        }
      });
    },
  };
}
