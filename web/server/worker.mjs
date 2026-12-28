import {calendar,createSet,exerciseVersion,utc,DAY} from './exercises.mjs';
import {score,BadAnswers,rank} from './scoring.mjs';
import {stepMs,pictureEnd} from '../public/model.mjs';
import {duration,ids,retired} from '../public/library.mjs';
import {accepts,vocabulary} from './words.mjs';

const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const error=(message,status=400)=>json({error:message},status);
const safeTag=v=>typeof v==='string'?v.trim().slice(0,100)||null:null;
const grace=10*60_000;
async function identify(header){
  const key=header?.match(/^Bearer (.+)$/)?.[1];
  if(!key||!uuid.test(key))return null;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function visit(db,request,user,body){
  if(!uuid.test(body.visit))return;
  let host=null;
  try{
    const u=new URL(body.referrer);
    if(['http:','https:'].includes(u.protocol)&&u.origin!==new URL(request.url).origin)host=u.hostname;
  }catch{}
  const page=['today','practice','profile','science','compare'].includes(body.page)?body.page:'today';
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO visitors(id) VALUES(?)').bind(user),
    db.prepare('INSERT OR IGNORE INTO visits(visitor_id,visit_id,page,referrer_host) VALUES(?,?,?,?)').bind(user,body.visit,page,host),
    db.prepare('INSERT OR IGNORE INTO visit_attribution VALUES(?,?,?,?,?,?,?)')
      .bind(user,body.visit,safeTag(body.source),safeTag(body.medium),safeTag(body.campaign),
        safeTag(request.cf?.country),safeTag(request.cf?.region))
  ]);
}

async function history(db,user,now){
  const {results}=await db.prepare(
    "SELECT day,exercise,version,score,json_extract(result,'$.attempted') AS attempted,elapsed_ms AS elapsed FROM games WHERE visitor_id=? AND mode='daily' AND interrupted=0 AND score IS NOT NULL ORDER BY day DESC LIMIT 365"
  ).bind(user).all();
  if(!results.length)return [];
  // One grouped query, scoped to this player's editions. Only settled editions get a rank.
  const {results:ranks}=await db.prepare(
    "WITH mine AS (SELECT day,exercise,version,score FROM games WHERE visitor_id=? AND mode='daily' AND interrupted=0 AND score IS NOT NULL ORDER BY day DESC LIMIT 365) "+
    "SELECT m.day,COUNT(*) AS n,SUM(CASE WHEN (m.exercise='symbols' AND m.version>=2) OR m.exercise IN ('grid','parallel') THEN g.score>m.score ELSE g.score<m.score END) AS lower,SUM(g.score=m.score) AS tied FROM mine m "+
    "JOIN games g ON g.day=m.day AND g.version=m.version AND g.exercise=m.exercise "+
    "WHERE g.mode='daily' AND g.interrupted=0 AND g.score IS NOT NULL AND m.day<? GROUP BY m.day"
  ).bind(user,utc(now-grace)).all();
  const percentiles=new Map(ranks.map(r=>[r.day,{rank:rank(r.lower,r.tied,r.n),players:r.n,tied:r.tied}]));
  return results.map(r=>({...r,rank:null,...percentiles.get(r.day)}));
}

function session(row,items){
  if(!row)return null;
  const {day,mode,exercise,id,start_ms:start}=row;
  const result=row.result?JSON.parse(row.result):null;
  const data={id,day,mode,exercise,start,result,version:row.version};
  if(!result&&items)data.items=exercise==='words'?items.map(({scramble})=>scramble):items;
  if(!result&&items&&exercise==='words')data.vocabulary=vocabulary;
  return data;
}

async function loadItems(db,row){
  if(row.mode==='practice')return createSet(row.exercise,row.practice_seed,undefined,row.version);
  const edition=await db.prepare('SELECT items FROM editions WHERE day=?').bind(row.day).first();
  const items=JSON.parse(edition.items);
  if(row.exercise==='tracking'&&row.version===2)
    for(const item of items)item.targets=item.targets.slice(0,3);
  return items;
}

async function startGame(db,user,body,today,now){
  const practice=body.mode==='practice';
  const exercise=practice?body.exercise:today.exercise;
  const version=exerciseVersion(exercise);
  const legacyDaily=!practice&&retired(exercise);
  if((!ids.includes(exercise)&&!legacyDaily)||!['daily','practice'].includes(body.mode))return error('Choose a valid exercise.');
  if(!practice&&body.day!==today.day)return error('A new daily challenge is available. Reload to play.',409);
  await db.prepare('INSERT OR IGNORE INTO visitors(id) VALUES(?)').bind(user).run();
  const id=crypto.randomUUID();
  if(!practice){
    const pinned=await db.prepare('SELECT day FROM editions WHERE day=?').bind(today.day).first();
    if(!pinned){
      const items=createSet(exercise,crypto.randomUUID(),today.day);
      await db.prepare('INSERT OR IGNORE INTO editions VALUES(?,?,?,?)')
        .bind(today.day,exercise,version,JSON.stringify(items)).run();
    }
  }
  let seed=crypto.randomUUID();
  if(practice&&exercise==='symbols'&&uuid.test(body.seed))seed=body.seed;
  if(practice&&['A','B'].includes(body.pilot))seed='pilot-'+body.pilot;
  else if(practice&&exercise==='link'){
    const n=await db.prepare("SELECT COUNT(*) AS n FROM games WHERE visitor_id=? AND exercise='link' AND mode='practice'").bind(user).first('n');
    seed='pack-'+((parseInt(user.slice(0,4),16)+n)%16)+'-'+seed;
  }
  const insert=practice
    ?db.prepare("INSERT INTO games(id,visitor_id,day,exercise,mode,version,practice_seed,start_ms) VALUES(?,?,?,?,'practice',?,?,?)")
        .bind(id,user,today.day,exercise,version,seed,now+3000)
    :db.prepare("INSERT OR IGNORE INTO games(id,visitor_id,day,exercise,mode,version,start_ms) SELECT ?,?,day,exercise,'daily',version,? FROM editions WHERE day=?")
        .bind(id,user,now+3000,today.day);
  const select=practice?db.prepare('SELECT * FROM games WHERE id=?').bind(id):
    db.prepare("SELECT * FROM games WHERE visitor_id=? AND day=? AND mode='daily'").bind(user,today.day);
  const [,read]=await db.batch([insert,select]);
  const row=read.results[0];
  const items=row.result?null:await loadItems(db,row);
  return json({game:session(row,items),now:Date.now()});
}

export async function route(request,db,now=Date.now()){
  const url=new URL(request.url);
  if(request.method!=='POST')return error('Use POST.',405);
  const user=await identify(request.headers.get('Authorization'));
  if(!user)return error('Missing browser identity.',401);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return error('Expected JSON.',415);
  if(Number(request.headers.get('Content-Length'))>64000)return error('Too large.',413);
  const raw=await request.text();
  if(raw.length>64000)return error('Too large.',413);
  let body;
  try{body=JSON.parse(raw)}catch{return error('Invalid request.')}
  if(!body||typeof body!=='object')return error('Invalid request.');
  const {today,days}=calendar(utc(now));
  const action=url.pathname.slice('/api/'.length);
  // Keep a started edition stable even when the schedule changes mid-day.
  if(action==='home'||action==='start'){
    const pinned=await db.prepare('SELECT exercise FROM editions WHERE day=?').bind(today.day).first();
    if(pinned)today.exercise=pinned.exercise;
  }
  if(action==='home'){
    await visit(db,request,user,body);
    const [row,records,shared]=await Promise.all([
      db.prepare("SELECT * FROM games WHERE visitor_id=? AND day=? AND mode='daily'").bind(user,today.day).first(),
      history(db,user,now),
      db.prepare('SELECT id FROM comparisons WHERE owner=?').bind(user).first()
    ]);
    return json({today,days,game:session(row),records,shareId:shared?.id??null,now:Date.now()});
  }
  if(action==='start')return startGame(db,user,body,today,now);
  if(action==='compare'){
    if(!uuid.test(body.key))return error('Invalid comparison link.');
    const row=await db.prepare('SELECT snapshot FROM comparisons WHERE id=?').bind(body.key).first();
    return row?json({records:JSON.parse(row.snapshot)}):error('This comparison has been removed.',404);
  }
  if(action==='share'){
    const records=await history(db,user,now);
    if(!records.length)return error('Finish a daily challenge first.');
    const key=crypto.randomUUID();
    await db.prepare('INSERT OR REPLACE INTO comparisons(id,owner,snapshot) VALUES(?,?,?)')
      .bind(key,user,JSON.stringify(records)).run();
    return json({key});
  }
  if(action==='revoke'){
    await db.prepare('DELETE FROM comparisons WHERE owner=?').bind(user).run();
    return json({ok:true});
  }
  if(!['check','finish'].includes(action)||!uuid.test(body.id))return error('Unknown request.',404);
  const row=await db.prepare('SELECT * FROM games WHERE visitor_id=? AND id=?').bind(user,body.id).first();
  if(!row)return error('Round not found.',404);
  if(row.result)return json({game:session(row)});
  const elapsed=now-row.start_ms;
  const limit=duration(row.exercise);
  if(elapsed<0)return error('The round has not begun.',409);
  if(elapsed>limit+grace||row.mode==='daily'&&now>=Date.parse(row.day)+DAY+grace)
    return error('The submission window closed. You can still practise.',410);
  const items=await loadItems(db,row);
  if(action==='check'){
    if(row.exercise!=='words'||!Number.isInteger(body.i)||typeof body.word!=='string'||elapsed>limit+1000)
      return error('Word check unavailable.');
    return json({correct:accepts(items[body.i]?.word,body.word)});
  }
  if(stepMs[row.exercise]&&elapsed<limit-750)return error('This round is still running.',409);
  const frameMs=row.exercise==='tracking'&&Number.isFinite(body.frameMs)&&body.frameMs>0?body.frameMs:null;
  const result=score(row.exercise,items,body.answers,elapsed,{version:row.version,interrupted:!!body.interrupted,frameMs});
  if(row.exercise==='pictures'&&elapsed<(row.version>=4?pictureEnd(body.answers):limit)-100)
    return error('This round is still running.',409);
  if(row.exercise==='memory'&&Number.isInteger(body.maxDelay))result.maxDelay=body.maxDelay;
  if(row.exercise==='words'&&Array.isArray(body.exposure)&&body.exposure.length===items.length&&
     body.exposure.every(n=>Number.isInteger(n)&&n>=0&&n<=limit))result.exposure=body.exposure;
  result.elapsed=Math.min(limit,elapsed);
  result.input=['touch','mouse','keyboard','mixed','pen'].includes(body.input)?body.input:null;
  result.viewport=['small','large'].includes(body.viewport)?body.viewport:null;
  const responses=body.answers.map(({i,t,v,onset})=>({i,t,v,onset:Number.isInteger(onset)?onset:undefined}));
  const elapsedMs=Math.min(limit,elapsed);
  const [,read]=await db.batch([
    db.prepare('UPDATE games SET result=?,responses=?,elapsed_ms=?,score=?,accuracy=?,interrupted=?,completed_at=CASE WHEN ? THEN CURRENT_TIMESTAMP END WHERE id=? AND result IS NULL')
      .bind(JSON.stringify(result),JSON.stringify(responses),elapsedMs,result.eligible?result.score:null,result.accuracy,body.interrupted?1:0,result.valid?1:0,row.id),
    db.prepare('SELECT * FROM games WHERE id=?').bind(row.id)
  ]);
  return json({game:session(read.results[0])});
}

export default {
  async fetch(request,env){
    const origin=request.headers.get('Origin');
    if(origin && origin!==new URL(request.url).origin && origin!==env.FRONTEND_ORIGIN)
      return error('Unexpected origin.',403);
    let response;
    try{
      if(request.method==='OPTIONS')response=new Response(null,{status:204});
      else if(env.RATE_LIMITER&&!(await env.RATE_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'})).success)
        response=error('Too many requests. Try again in a minute.',429);
      else response=await route(request,env.DB);
    }
    catch(e){
      if(e instanceof BadAnswers)response=error(e.message);
      else{
        console.error(e.message);
        response=error('Unable to reach the game database. Please retry.',503);
      }
    }
    response.headers.set('Vary','Origin');
    if(origin){
      response.headers.set('Access-Control-Allow-Origin',origin);
      response.headers.set('Access-Control-Allow-Headers','Authorization, Content-Type');
      response.headers.set('Access-Control-Allow-Methods','POST, OPTIONS');
    }
    return response;
  }
};
