import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createTestHarness,unstable_splitSqlQuery} from 'wrangler';
import worker from '../server/worker.mjs';
import {duration} from '../public/library.mjs';

test('the Pages site has CORS access and other origins cannot submit',async()=>{
  const env={FRONTEND_ORIGIN:'https://emh.io'};
  const request=origin=>worker.fetch(new Request('https://game.example/api/home',{
    method:'OPTIONS',headers:{Origin:origin}
  }),env);
  const res=await request(env.FRONTEND_ORIGIN);
  assert.equal(res.status,204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),env.FRONTEND_ORIGIN);
  assert.match(res.headers.get('Access-Control-Allow-Headers'),/Authorization/);
  assert.equal((await request('https://example.org')).status,403);
});

test('D1 records one daily, separate practice, attributed visits and revocable snapshots',async t=>{
  const server=createTestHarness({workers:[{configPath:'./wrangler.jsonc'}]});
  t.after(()=>server.close());
  await server.listen();
  const {DB:db}=await server.getWorker().getEnv();
  const sql=await readFile('server/migrations/0001_baseline.sql','utf8');
  for(const query of unstable_splitSqlQuery(sql))await db.prepare(query).run();
  const player=crypto.randomUUID(),other=crypto.randomUUID();
  const send=(action,data={},key=player)=>server.fetch('/api/'+action,{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(data)
  });
  const call=async(...args)=>{
    const response=await send(...args);
    const data=await response.json();
    assert.equal(response.status,200,data.error);
    return data;
  };
  const visit={visit:crypto.randomUUID(),page:'today',referrer:'https://example.net/path?name=private',source:'friends'};
  const {today}=await call('home',visit);
  await call('home',visit);
  const stats=await db.prepare('SELECT COUNT(*) AS n,referrer_host,source,visitor_id FROM visits JOIN visit_attribution USING(visitor_id,visit_id)').first();
  assert.equal(stats.n,1);
  assert.equal(stats.referrer_host,'example.net');
  assert.equal(stats.source,'friends');
  assert.notEqual(stats.visitor_id,player);
  assert.equal((await send('home',{},'bad-id')).status,401);
  assert.equal((await send('start',{mode:'daily',day:'2000-01-01'})).status,409);
  // Pin a known edition so the integration test is independent of today's game.
  const {createSet}=await import('../server/exercises.mjs');
  await db.prepare("INSERT INTO editions VALUES(?,?,?,?)").bind(today.day,'symbols',3,JSON.stringify(createSet('symbols','worker',today.day))).run();
  const params={mode:'daily',day:today.day};
  const [a,b,c]=await Promise.all([call('start',params),call('start',params),call('start',params,other)]);
  assert.deepEqual(a.game,b.game);
  assert.deepEqual(a.game.items,c.game.items);
  assert.notEqual(a.game.id,c.game.id);
  const {id,exercise}=a.game;
  const daily=(await db.prepare('SELECT items FROM editions WHERE day=?').bind(today.day).first()).items;
  const data=JSON.parse(daily);
  function perfect(exercise,data){
    let time=0;
    return (data.items??data).flatMap((item,i)=>{
      let t=i*500+450,v;
      if(exercise==='tracking'){v=item.targets;t=i*16000+7100}
      if(exercise==='symbols'){v=data.key.indexOf(item)%3;t=i*65+60}
      if(exercise==='math')v=item.options.indexOf(item.a-item.b);
      if(exercise==='words')v=item.word;
      if(exercise==='rotation')v=item.flip;
      if(exercise==='memory'){
        if(i<2||data[i-2]!==item)return [];
        v=1;t=i*1750+500;
      }
      if(exercise==='pictures'){
        if(data.indexOf(item)===i){time+=3000;return []}
        time+=650;t=time;v=1;
      }
      return [{i,v,t,onset:exercise==='pictures'?t-650:t-50}];
    });
  }
  const body={id,answers:perfect(exercise,data),frameMs:17};
  assert.equal((await send('finish',body,other)).status,404);
  const elapse=(key,ms)=>db.prepare('UPDATE games SET start_ms=? WHERE id=?').bind(Date.now()-ms,key).run();
  await elapse(id,duration(exercise));
  assert.equal((await send('finish',{id,answers:[{i:-1,v:5,t:1}]})).status,400);
  const result=await call('finish',body);
  assert.equal(result.game.result.valid,true);
  assert.deepEqual(await call('finish',{id,answers:[]}),result);
  assert.equal((await call('start',params)).game.items,undefined);
  assert.equal((await call('home')).records.length,1);
  const practice=await call('start',{mode:'practice',exercise:'words'});
  const practiceId=practice.game.id;
  const scramble=practice.game.items[0];
  assert.match(scramble,/^[a-z]{6}$/);
  await elapse(practiceId,2000);
  assert.equal((await call('check',{id:practiceId,i:0,word:scramble})).correct,false);
  assert.equal((await call('finish',{id:practiceId,answers:[]})).game.result.valid,false);
  const blank=await call('start',{mode:'practice',exercise:'pictures'});
  assert.equal(blank.game.version,5);
  const pictures=blank.game.items;
  const repeats=perfect('pictures',pictures);
  assert.equal(repeats.length,25);
  await elapse(blank.game.id,5000);
  assert.equal((await send('finish',{id:blank.game.id,answers:[]})).status,409);
  await elapse(blank.game.id,duration('pictures'));
  const recall=await call('finish',{id:blank.game.id,answers:repeats});
  assert.equal(recall.game.result.hits,25);
  assert.equal(recall.game.result.score,50);
  for(const retired of ['math','add','subtract','multiply','divide'])
    assert.equal((await send('start',{mode:'practice',exercise:retired})).status,400);
  const p=await call('start',{mode:'practice',exercise:'arithmetic'});
  await elapse(p.game.id,2000);
  await call('finish',{id:p.game.id,answers:[{i:0,v:0,t:450,onset:0}]});
  const {records}=await call('home');
  assert.equal(records.length,1);
  assert.equal('rank' in records[0],false);
  assert.equal(await db.prepare('SELECT COUNT(*) FROM games WHERE completed_at IS NOT NULL').first('COUNT(*)'),3);
  const first=await call('share');
  assert.deepEqual((await call('compare',first,other)).records,records);
  assert.deepEqual(Object.keys(records[0]).sort(),['attempted','day','elapsed','exercise','score','version']);
  const second=await call('share');
  assert.notEqual(second.key,first.key);
  assert.equal((await send('compare',first,other)).status,404);
  await call('revoke');
  assert.equal((await send('compare',second,other)).status,404);

  // Even a settled edition with ten other players has no relative ranking.
  for(let i=0;i<12;i++){
    const visitor=i===0?stats.visitor_id:crypto.randomUUID();
    await db.prepare('INSERT OR IGNORE INTO visitors(id) VALUES(?)').bind(visitor).run();
    await db.prepare("INSERT INTO games(id,visitor_id,day,exercise,mode,version,start_ms,score,accuracy,interrupted) VALUES(?,?,'2020-01-01','symbols','daily',?,0,?,100,?)")
      .bind(crypto.randomUUID(),visitor,i===11?1:2,i>=10?300:400+i*10,i===10?1:0).run();
  }
  const prior=(await call('home')).records.find(r=>r.day==='2020-01-01');
  assert.equal(prior.score,400);
  assert.equal('rank' in prior,false);
  assert.equal('players' in prior,false);
  await elapse(c.game.id,duration(exercise));
  const interrupted=await call('finish',{...body,id:c.game.id,interrupted:true},other);
  assert.ok(!interrupted.game.result.eligible);
  assert.equal((await call('home',{},other)).records.length,0);
});

test('daily typed forms and practice share one score, experimental forms stay out of history',async t=>{
  const server=createTestHarness({workers:[{configPath:'./wrangler.jsonc'}]});
  t.after(()=>server.close());
  await server.listen();
  const {DB:db}=await server.getWorker().getEnv();
  for(const sql of unstable_splitSqlQuery(await readFile('server/migrations/0001_baseline.sql','utf8')))await db.prepare(sql).run();
  const {route}=await import('../server/worker.mjs');
  const {calendar}=await import('../server/exercises.mjs');
  const {calculate}=await import('../public/drills.mjs');
  const user=crypto.randomUUID(),day='2026-12-28',now=Date.parse(day)+3600000;
  const call=async(action,body,time=now)=>{
    const response=await route(new Request('https://game.example/api/'+action,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+user},body:JSON.stringify(body)
    }),db,time);
    const data=await response.json();
    assert.equal(response.status,200,data.error);
    return data;
  };
  const exercise=calendar(day).today.exercise;
  for(const mode of ['daily','practice']){
    const {game}=await call('start',{mode,day,exercise,pilot:'A'});
    assert.equal(game.exercise,exercise);
    assert.equal(game.exercise,'arithmetic');
    const answers=game.items.map((x,i)=>({i,onset:i*1000,t:i*1000+850,v:calculate(x.op,x)}));
    const body={id:game.id,answers,input:'keyboard',viewport:'large'};
    const {game:finished}=await call('finish',body,now+54000);
    assert.equal(finished.result.score,48);
    assert.equal(finished.result.input,'keyboard');
    assert.equal(finished.result.eligible,true);
    const home=await call('home',{});
    assert.equal(home.records.length,1);
    assert.equal(home.rounds.length,mode==='daily'?1:2);
    assert(home.rounds.every(r=>r.score===48));
  }
  const {game:again}=await call('start',{mode:'practice',exercise,day},now+55000);
  const another=again.items.map((x,i)=>({i,onset:i*1000,t:i*1000+500,v:calculate(x.op,x)+(i%2)}));
  await call('finish',{id:again.id,answers:another},now+109000);
  const privateHome=await call('home',{});
  assert.deepEqual(privateHome.rounds.filter(r=>r.mode==='practice').map(r=>r.score),[48,24]);
  const {key}=await call('share',{});
  const snapshot=await call('compare',{key});
  assert.deepEqual(snapshot.records,privateHome.records);
  assert.equal(snapshot.records.length,1);
  assert.equal(snapshot.rounds,undefined);
  const redrawDay='2027-01-03',redrawTime=Date.parse(redrawDay)+3600000;
  const {game:round}=await call('start',{mode:'daily',day:redrawDay},redrawTime);
  assert.equal(round.exercise,'redraw');
  const answers=round.items.map((v,i)=>({i,onset:7000+10000*i,t:8000+10000*i,v}));
  const {game:result}=await call('finish',{id:round.id,answers},redrawTime+63000);
  assert.equal(result.result.score,36);
  assert.equal((await call('home',{},redrawTime+64000)).records[0].score,36);
  const start=pilot=>call('start',{mode:'practice',exercise:'link',pilot}).then(d=>d.game.items);
  assert.deepEqual(await start('A'),await start('A'));
  assert.notDeepEqual(await start('A'),await start('B'));
});
