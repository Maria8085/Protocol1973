import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { advance, initialState } from '../src/engine.js';
import { agenda } from '../src/scenario.js';
import { planTimes } from '../src/plan.js';
import { createVoicePlayback } from '../src/briefingAudio.js';
import story from '../src/story-data.json' with { type: 'json' };
import radio from '../src/radio.json' with { type: 'json' };

const act = (s, action, value) => advance(s, { action, value }, story);
const jump = name => act({ ...initialState(), agent: 'Маяк' }, 'jump', name);
const ids = entries => entries.map(e => e.radioId);

test('все записи переговоров доступны по отдельности', () => {
  const clips = Object.values(radio);
  assert.equal(new Set(clips).size, clips.length);
  for (const id of clips) {
    assert.ok(statSync(new URL('../art/audio/radio/' + id + '.mp3', import.meta.url)).size > 1000, id);
  }
  for (const [prefix,count] of Object.entries({ report:15, reader:20, trial:42, finale:19 })) {
    assert.equal(clips.filter(k => k.startsWith(prefix+'-')).length,count);
  }
});

test('переходы от отчёта к считывателю, раскрытию и запросу досье сохраняют голоса', () => {
  let s = jump('step8');
  assert.equal(s.log.at(-1).radioId,'report-01');
  function check(action, wanted, value) {
    const n=s.log.length;
    s=act(s,action,value);
    assert.deepEqual(ids(s.log.slice(n)),wanted);
  }
  check('station-hint',['report-10']);
  check('station-hint',['report-11']);
  s={...s,values:{claim:'quit',proof:'resume'}};
  check('check',['report-02','report-03','report-04','report-05','report-06']);
  check('call-reader',['report-07','report-08','report-09','reader-04']);
  check('transfer-socket',[],'2');
  check('transfer-frequency',['reader-05','reader-06','reader-07'],124);
  check('transfer-cancel',['reader-14','reader-15','reader-16']);
  check('transfer-socket',[],'2');
  check('transfer-frequency',['reader-05','reader-17'],124);
  check('transfer-hold',['reader-08','reader-09']);
  check('check',['reader-10','reader-11','reader-12','reader-13']);
  check('dossier-reminder',['trial-01']);
  check('station-hint',['trial-02']);
  check('recognize',['trial-03','trial-04','trial-05']);
  check('station-hint',['trial-06']);
  check('submit-dossier',['trial-07','trial-08','trial-09']);
});

test('каждая первая ошибка и каждая подсказка расписания озвучены', () => {
  const s = jump('step10');
  const heard = new Set();
  const values = {};
  for (const {agent} of agenda) planTimes.forEach((time,i)=>{values[agent+' '+time]=String(i);});
  for (const {agent} of agenda) {
    for (let i=0;i<3;i++) for (let j=i+1;j<4;j++) {
      const wrong = advance({...s,values},{action:'swap-plan',field:agent,value:[i,j]},story);
      for (const action of ['station-hint','check']) {
        const line=act(wrong,action).log.at(-1);
        assert.match(line.radioId ?? '',/^trial-/,line.message);
        heard.add(line.radioId);
      }
    }
  }
  assert.equal(heard.size,27);
  assert.equal(act({...s,values},'station-hint').log.at(-1).radioId,'trial-28');
  const result=act({...s,values},'check');
  assert.deepEqual(ids(result.log.slice(-4)),['trial-38','trial-39','trial-40','trial-41']);
  assert.equal(act(result,'station-hint').log.at(-1).radioId,'trial-42');
});

test('все реплики общего канала идут в порядке сценария, включая представление Паука', () => {
  let s = jump('unpack');
  for (let i=0;i<story.final.length;i++) {
    assert.equal(s.log.at(-1).radioId,'finale-'+String(i+1).padStart(2,'0'));
    s=act(s,'dialog');
  }
  assert.equal(act(s,'open-attachment').screen,'birthday');
});

test('пауза и отмена загрузки не завершают реплику общего канала', async t => {
  const prev = globalThis.Audio;
  t.after(()=>{ if(prev) globalThis.Audio=prev; else delete globalThis.Audio; });
  let audio, reject, finished=0;
  globalThis.Audio = class {
    constructor(){audio=this;this.duration=4;this.currentTime=1;}
    play(){this.paused=false;return new Promise((_,fail)=>{reject=fail;});}
    pause(){this.paused=true;reject?.(new Error('pause'));}
    removeAttribute(){}
    load(){}
  };
  const voice=createVoicePlayback('test',()=>finished++);
  await Promise.resolve();
  voice.setPaused(true);
  assert.ok(audio.paused);
  assert.equal(voice.progress,.25);
  voice.setPaused(false);
  await Promise.resolve();
  assert.equal(finished,0);
  assert.equal(audio.currentTime,1);
  audio.onended();
  assert.equal(finished,1);
});
