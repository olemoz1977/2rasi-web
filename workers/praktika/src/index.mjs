import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server';
import {catalog,getScenario} from '../../../praktika/content/catalog.mjs';
import {replay,result,unlockedLevels} from '../../../praktika/engine.mjs';
const prodOrigins=new Set(['https://2rasi.com','https://www.2rasi.com','https://2rasi.lt','https://www.2rasi.lt']);
const enc=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
async function hash(s){return b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))));}
function fail(code,status=400){throw Object.assign(Error(code),{status,code});}
function origins(env){return new Set([...prodOrigins,env.AUTH_ORIGIN]);}
function reply(data,status,origin,env){return new Response(status===204?null:JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':origins(env).has(origin)?origin:'null','Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS','Vary':'Origin','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
async function input(request){
 if(Number(request.headers.get('Content-Length')||0)>65536)fail('payload_too_large',413);
 if(!request.body)fail('invalid_json');
 const reader=request.body.getReader();let total=0,parts=[];
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>65536){await reader.cancel();fail('payload_too_large',413);}parts.push(value);}
 const data=new Uint8Array(total);let offset=0;for(const p of parts){data.set(p,offset);offset+=p.byteLength;}
 try{return JSON.parse(new TextDecoder().decode(data));}catch{fail('invalid_json');}
}
export async function rate(request,env){
 const ip=request.headers.get('CF-Connecting-IP')||'local';
 const now=Date.now(),expiry=Math.floor(now/600000)*600000+600000;
 const key=await hash(ip+':'+expiry);
 const row=await env.DB.prepare('INSERT INTO request_limits(bucket,count,expires) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(key,expiry).first();
 if(row.count>40)fail('rate_limited',429);
}
async function session(request,env,required=true){
 const token=request.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
 if(!token){if(required)fail('sign_in_required',401);return null;}
 const s=await env.DB.prepare('SELECT s.user_id,l.name FROM sessions s JOIN learners l ON l.id=s.user_id WHERE s.token_hash=? AND s.expires>?').bind(await hash(token),Date.now()).first();
 if(!s&&required)fail('session_expired',401);return s;
}
async function progress(env,userId){
 const {results}=await env.DB.prepare('SELECT DISTINCT scenario_id FROM attempts WHERE user_id=? AND qualified=1').bind(userId).all();
 const qualified=results.map(r=>r.scenario_id);
 return {qualified,unlocked:unlockedLevels(catalog,qualified)};
}
async function issue(env,userId){const token=random();await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires) VALUES(?,?,?)').bind(await hash(token),userId,Date.now()+7*86400000).run();return token;}
async function cleanup(env){await env.DB.batch(['challenges','sessions','request_limits'].map(table=>env.DB.prepare('DELETE FROM '+table+' WHERE expires<?').bind(Date.now())));}
export default {async fetch(request,env,ctx){
 const origin=request.headers.get('Origin')||'',url=new URL(request.url),path=url.pathname;
 try{
 if(path==='/health')return reply({ok:true,service:'2rasi-praktika',version:'1.0.0'},200,origin,env);
 if(!origins(env).has(origin))fail('origin_not_allowed',403);
 if(request.method==='OPTIONS')return reply({},204,origin,env);
 if(ctx&&Math.random()<0.02)ctx.waitUntil(cleanup(env));
 if(path==='/me'&&request.method==='GET'){
 const s=await session(request,env);const p=await progress(env,s.user_id);
 const {results}=await env.DB.prepare('SELECT id,scenario_id,scenario_version,qualified,result_json,created_at FROM attempts WHERE user_id=? ORDER BY created_at DESC LIMIT 50').bind(s.user_id).all();
 return reply({user:{id:s.user_id,name:s.name},...p,attempts:results.map(a=>({...a,result:JSON.parse(a.result_json),result_json:undefined}))},200,origin,env);
 }
 if(path==='/account'&&request.method==='DELETE'){
 const s=await session(request,env);await env.DB.prepare('DELETE FROM learners WHERE id=?').bind(s.user_id).run();return reply({ok:true},200,origin,env);
 }
 if(request.method!=='POST')fail('not_found',404);
 const body=await input(request);
 if(path.startsWith('/auth/'))await rate(request,env);
 if(path==='/auth/logout'){
 const token=request.headers.get('Authorization')?.slice(7)||'';
 await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(token)).run();return reply({ok:true},200,origin,env);
 }
 if(path==='/auth/register/options'){
 if(origin!==env.AUTH_ORIGIN)fail('use_primary_domain',400);
 const existing=await session(request,env,false);
 const name=existing?.name||String(body.name||'').trim();
 if(name.length<2||name.length>60)fail('invalid_name');
 const userId=existing?.user_id||crypto.randomUUID();
 const passkeys=existing?(await env.DB.prepare('SELECT id FROM passkeys WHERE user_id=?').bind(userId).all()).results:[];
 const options=await generateRegistrationOptions({rpName:'2rasi Praktika',rpID:env.RP_ID,userID:enc.encode(userId),userName:name,attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'},excludeCredentials:passkeys.map(p=>({id:p.id}))});
 const challengeId=crypto.randomUUID();
 await env.DB.prepare('INSERT INTO challenges VALUES(?,?,?,?,?,?,?)').bind(challengeId,options.challenge,userId,name,existing?'add':'register',origin,Date.now()+300000).run();
 return reply({options,challengeId},200,origin,env);
 }
 if(path==='/auth/login/options'){
 if(origin!==env.AUTH_ORIGIN)fail('use_primary_domain');
 const options=await generateAuthenticationOptions({rpID:env.RP_ID,userVerification:'required'});
 const challengeId=crypto.randomUUID();
 await env.DB.prepare('INSERT INTO challenges VALUES(?,?,?,?,?,?,?)').bind(challengeId,options.challenge,'','','login',origin,Date.now()+300000).run();
 return reply({options,challengeId},200,origin,env);
 }
 if(path==='/auth/register/verify'||path==='/auth/login/verify'){
 const c=await env.DB.prepare('DELETE FROM challenges WHERE id=? AND origin=? AND expires>? RETURNING *').bind(String(body.challengeId||''),origin,Date.now()).first();
 if(!c)fail('challenge_expired');
 let userId;
 if(path==='/auth/register/verify'){
 if(!['register','add'].includes(c.kind))fail('wrong_challenge');
 if(c.kind==='add'){const s=await session(request,env);if(s.user_id!==c.user_id)fail('wrong_user',403);}
 let v;try{v=await verifyRegistrationResponse({response:body.credential,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:env.RP_ID,requireUserVerification:true});}catch{fail('verification_failed');}
 if(!v.verified||!v.registrationInfo)fail('verification_failed');
 userId=c.user_id;const cred=v.registrationInfo.credential;
 const statements=[];
 if(c.kind==='register')statements.push(env.DB.prepare('INSERT INTO learners VALUES(?,?,?)').bind(userId,c.name,Date.now()));
 statements.push(env.DB.prepare('INSERT INTO passkeys VALUES(?,?,?,?,?)').bind(cred.id,userId,b64(cred.publicKey),cred.counter,JSON.stringify(cred.transports||[])));
 await env.DB.batch(statements);
 }else{
 if(c.kind!=='login')fail('wrong_challenge');
 const credential=await env.DB.prepare('SELECT * FROM passkeys WHERE id=?').bind(String(body.credential?.id||'')).first();
 if(!credential)fail('verification_failed',401);
 let v;try{v=await verifyAuthenticationResponse({response:body.credential,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:env.RP_ID,credential:{id:credential.id,publicKey:bytes(credential.public_key),counter:credential.counter,transports:JSON.parse(credential.transports)},requireUserVerification:true});}catch{fail('verification_failed',401);}
 if(!v.verified)fail('verification_failed',401);
 await env.DB.prepare('UPDATE passkeys SET counter=MAX(counter,?) WHERE id=?').bind(v.authenticationInfo.newCounter,credential.id).run();userId=credential.user_id;
 }
 return reply({token:await issue(env,userId)},200,origin,env);
 }
 if(path==='/attempts'){
 const s=await session(request,env);
 if(!/^[A-Za-z0-9-]{20,64}$/.test(body.attemptId||''))fail('invalid_attempt');
 let sc;try{sc=getScenario(body.scenarioId);}catch{fail('unknown_scenario');}
 if(body.version!==sc.version&&!(sc.compatibleVersions||[]).includes(body.version))fail('scenario_version_changed',409);
 const p=await progress(env,s.user_id);
 if(!p.unlocked.includes(sc.level))fail('level_locked',403);
 const previous=await env.DB.prepare('SELECT result_json FROM attempts WHERE user_id=? AND id=?').bind(s.user_id,body.attemptId).first();
 if(previous)return reply({result:JSON.parse(previous.result_json),...p},200,origin,env);
 let run,r;try{run=replay(sc,body.choices);r=result(sc,run);r.scenarioVersion=sc.version;r.sourceVersion=body.version;}catch{fail('invalid_history');}
 await env.DB.prepare('INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,id) DO NOTHING').bind(s.user_id,body.attemptId,sc.id,body.version,r.engineVersion,'lt',r.qualified?1:0,JSON.stringify(run.history),JSON.stringify(r),Date.now()).run();
 return reply({result:r,...await progress(env,s.user_id)},201,origin,env);
 }
 fail('not_found',404);
 }catch(e){return reply({error:e.code||'service_error'},e.status||500,origin,env);}
}};
