import {catalog,scenarios,getScenario,methods} from './content/catalog.mjs';
import {start,current,advance,replay,result} from './engine.mjs';
import {uploadPending} from './sync.mjs';
const $=id=>document.getElementById(id),config=window.PRAKTIKA_CONFIG||{},STORE='2rasi.practice.v1',TOKEN='2rasi.practice.session';
let local={draft:null,attempts:[]},token='',me=null,busy=false,active=null,run=null,attemptId=null,syncJob=null;
try{local=JSON.parse(localStorage.getItem(STORE))||local;token=sessionStorage.getItem(TOKEN)||'';}catch{}
if(!local||typeof local!=='object'||Array.isArray(local))local={draft:null,attempts:[]};
if(!Array.isArray(local.attempts))local.attempts=[];
function persist(){try{localStorage.setItem(STORE,JSON.stringify(local));}catch{notice('Nepavyko išsaugoti šiame įrenginyje. Šio bandymo nebus galima atkurti.');}}
function notice(s=''){$('notice').textContent=s;}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn,cls=''){const b=el('button',text,cls);b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await fn();}catch(e){notice(message(e));}finally{busy=false;b.disabled=false;}};return b;}
const messages={sign_in_required:'Prisijunk, kad tęstum.',session_expired:'Prisijungimas baigėsi. Prisijunk dar kartą.',verification_failed:'Prieigos rakto patikrinti nepavyko. Pabandyk dar kartą.',challenge_expired:'Prisijungimo užklausa baigėsi. Pradėk iš naujo.',level_locked:'Šis lygis dar neatrakintas.',scenario_version_changed:'Situacija atnaujinta. Pradėk naują bandymą.',invalid_history:'Bandymo istorija neatitinka scenarijaus. Pradėk naują bandymą.',rate_limited:'Per daug bandymų. Pabandyk vėliau.',service_error:'Paslauga laikinai nepasiekiama.',invalid_name:'Įrašyk 2–60 simbolių vardą arba slapyvardį.',save_not_confirmed:'Išsaugojimas dar nepatvirtintas. Bandymas liko šiame įrenginyje; kartoti jo nereikia.'};
function message(e){if(e.name==='AbortError')return 'Serveris neatsakė laiku. Bandymas liko šiame įrenginyje; išsaugojimą galima pakartoti.';if(e.name==='NotAllowedError')return 'Prieigos rakto veiksmas atšauktas arba nepatvirtintas.';return messages[e.message]||e.message||'Veiksmo atlikti nepavyko.';}
async function api(path,body,method=body?'POST':'GET'){
 if(!config.apiBase)throw Error('Paskyrų paslauga dar neprijungta. Pirmą lygį gali išbandyti kaip svečias.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{const r=await fetch(config.apiBase+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined,signal:controller.signal});const data=await r.json();if(!r.ok){if(r.status===401){token='';me=null;try{sessionStorage.removeItem(TOKEN);}catch{}}throw Error(data.error||'service_error');}return data;}finally{clearTimeout(timer);}
}
async function refresh(){if(token){me=await api('/me');}else me=null;}
function setView(title){const v=$('view');v.replaceChildren();const h=el('h1',title);h.tabIndex=-1;v.append(h);h.focus();return v;}
function card(){return el('div',undefined,'card');}

function replayLocal(s,a){if(a.version!==s.version&&!(s.compatibleVersions||[]).includes(a.version))throw Error('scenario_version_changed');return replay(s,a.choices);}
function blockers(s,r){return (r.evidence||[]).filter(e=>s.required.includes(e.id)&&!e.met);}
function evidenceRow(s,e){
 const row=el('div',undefined,'evidence'),required=s.required.includes(e.id);
 row.append(el('strong',(e.met?'✓ Įvykdyta: ':'Dar praktikuoti: ')+e.label,e.met?'met':'gap'),el('p',e.feedback));
 if(!e.met)row.append(el('p',required?'Šis kriterijus reikalingas kitam lygiui.':'Papildoma pastaba; ši dalis lygio atrakinimo neblokuoja.','muted'));
 if(!e.met&&e.decisions?.length){const d=el('details');d.append(el('summary','Su šiuo kriterijumi susiję mano sprendimai'));for(const h of e.decisions){const n=s.nodes[h.node],c=n?.choices.find(c=>c.id===h.choice);if(c)d.append(el('p',n.title+': '+c.text));}row.append(d);}
 return row;
}
function unlockCard(level){
 const box=el('div',undefined,'feedback');box.append(el('h3',level.id+' lygis dar užrakintas'));
 for(const id of level.prerequisites.filter(id=>!me.qualified.includes(id))){
 const s=getScenario(id),pending=local.attempts.filter(a=>a.scenarioId===id&&!a.synced).reverse().find(a=>{try{return replayLocal(s,a).ended;}catch{return false;}}),attempt=me.attempts?.find(a=>a.scenario_id===id),missing=attempt?blockers(s,attempt.result):[];
 if(pending){box.append(el('p',result(s,replayLocal(s,pending)).qualified?'Šiame įrenginyje jau yra tinkamas baigtas bandymas, bet jis dar neperkeltas į paskyrą. Kartoti situacijos nereikia.':'Šiame įrenginyje yra naujesnis baigtas bandymas, dar neperkeltas į paskyrą. Išsaugok jį, kad mokymosi kelias rodytų naujausią rezultatą.'));
 box.append(button('Išsaugoti atliktą bandymą',async()=>{await syncAttempts(pending.attemptId);showHome();notice('Pažanga atnaujinta. Gali tęsti kitą lygį.');},'primary'));continue;}
 if(missing.length){box.append(el('p','Paskutiniame bandyme trūko: '+missing.map(e=>e.label.toLowerCase()).join(', ')+'.'));for(const e of missing)box.append(el('p',e.feedback));}
 else box.append(el('p','Pirmiausia išsaugok šios situacijos bandymą su įvykdytais atrakinimo kriterijais: '+s.title+'.'));
 box.append(button('Pakartoti „'+s.title+'“',()=>begin(s),'primary'));
 }
 box.append(el('p','Vien užbaigti ar išsaugoti bandymą nepakanka. Kitą lygį atrakina įvykdyti būtini praktikos kriterijai.','muted'));
 return box;
}

function showHome(){
 notice();const v=setView('Praktikuok sprendimus. Stebėk pasekmes.');
 v.append(el('p',me?'Sveikas, '+me.user.name+'. Tavo pažanga saugoma paskyroje.':'Pirmą lygį išbandyk be registracijos. Prisijungęs galėsi išsaugoti pažangą ir tęsti kitus lygius.'));
 if(local.draft){const box=card();box.append(el('h2','Nebaigtas bandymas'),button('Tęsti bandymą',resume,'primary'));v.append(box);}
 const grid=el('div',undefined,'grid');v.append(grid);
 for(const level of catalog.levels){
 const open=level.guest||me?.unlocked.includes(level.id),box=card();
 box.append(el('span',level.id+' lygis','tag'),el('h2',level.title));
 for(const id of level.scenarioIds){const s=getScenario(id);box.append(el('h3',s.title),el('p',s.topic+' · '+s.minutes+' min.','muted'));
 const done=me?.qualified.includes(id);
 if(done)box.append(el('p','Atrakinimo sąlygos įvykdytos. Gali kartoti.','met'));
 if(open)box.append(button('Pradėti situaciją',()=>begin(s),'primary'));
 else if(me)box.append(unlockCard(level));
 else box.append(el('p','Reikės paskyros ir pirmo lygio praktikos kriterijų.'),button('Mano paskyra',showAccount));}
 grid.append(box);}
 if(local.attempts.length){const h=card();h.append(el('h2','Šio įrenginio bandymai'));for(const a of [...local.attempts].reverse().slice(0,8)){const p=el('p',getScenario(a.scenarioId).title+' · '+(a.synced?'perkelta į paskyrą':'šiame įrenginyje'));h.append(p);}h.append(button('Ištrinti vietinius bandymus',()=>{if(confirm('Ištrinti šio įrenginio bandymus? Paskyros įrašai liks.')){local={draft:null,attempts:[]};persist();showHome();}}));v.append(h);}
}
function begin(s){
 if(local.draft&&!confirm('Pradėti naują bandymą vietoje nebaigto?'))return;
 if(!catalog.levels.find(l=>l.id===s.level).guest&&!me?.unlocked.includes(s.level)){showAccount();return;}
 active=s;run=start(s);attemptId=crypto.randomUUID();saveDraft();showScene();
}
function saveDraft(){local.draft={attemptId,scenarioId:active.id,version:active.version,choices:run.history.map(e=>e.choice)};persist();}
function resume(){
 const d=local.draft,s=getScenario(d.scenarioId);
 if(s.version!==d.version&&!(s.compatibleVersions||[]).includes(d.version)){local.draft=null;persist();notice('Ankstesnės versijos bandymas nebetęsiamas. Pradėk naują.');return;}
 if(!catalog.levels.find(l=>l.id===s.level).guest&&!me?.unlocked.includes(s.level)){showAccount();return;}
 active=s;attemptId=d.attemptId;run=start(s);
 for(const id of d.choices)run=advance(s,run,id);
 if(run.ended)showResult();else showScene();
}
function showScene(){
 const n=current(active,run),v=setView(n.title);
 const meta=el('p',active.title+' · žingsnių: '+run.history.length,'muted');v.append(meta);
 const box=card();box.append(el('p',n.body));
 const choices=el('div',undefined,'choices');
 for(const c of n.choices)choices.append(button(c.text,()=>{run=advance(active,run,c.id);saveDraft();if(run.ended)showResult();else showScene();}));
 box.append(choices);v.append(box);
 const row=el('div',undefined,'row');row.append(button('Metodo atmintinė',()=>showTheory(active.method)),button('Grįžti į mokymosi kelią',showHome));v.append(row);
 const facts=el('details');facts.append(el('summary','Mano sprendimų eiga'));for(const h of run.history){const n=active.nodes[h.node],c=n.choices.find(c=>c.id===h.choice);facts.append(el('p',n.title+': '+c.text));}v.append(facts);
}
function showResult(){
 const r=result(active,run),v=setView('Ką parodė tavo sprendimai');
 let a=local.attempts.find(x=>x.attemptId===attemptId);
 if(!a){a={attemptId,scenarioId:active.id,version:active.version,locale:'lt',choices:run.history.map(e=>e.choice),createdAt:new Date().toISOString(),synced:false};local.attempts.push(a);local.attempts=local.attempts.slice(-50);}
 local.draft=null;persist();
 v.append(el('p',r.outcome),el('p',r.qualified?'Šio scenarijaus atrakinimo kriterijai įvykdyti. Tai praktikos rezultatas, o ne profesinės kompetencijos patvirtinimas.':'Bandymas užbaigtas. Prieš kitą lygį verta pakartoti praktiką pagal žemiau esančias pastabas.','muted'));
 const missing=blockers(active,r);if(missing.length)v.append(el('p','Kitą lygį blokuoja '+missing.length+' '+(missing.length===1?'kriterijus: ':'kriterijai: ')+missing.map(e=>e.label.toLowerCase()).join(', ')+'.','feedback'));
 const box=card();for(const e of r.evidence)box.append(evidenceRow(active,e));v.append(box);
 const saveStatus=el('p',me?(a.synced?'Bandymas jau išsaugotas paskyroje.':'Baigtas bandymas bus automatiškai išsaugotas paskyroje.'):'Bandymas saugomas šiame įrenginyje. Prisijungęs galėsi jį perkelti.','feedback');saveStatus.id='attempt-save-status';saveStatus.setAttribute('role','status');v.append(saveStatus);
 const actions=el('div',undefined,'row'),nextActions=el('div',undefined,'row');
 const saveCurrent=async()=>{
 saveStatus.textContent='Saugoma paskyroje…';
 try{await syncAttempts(a.attemptId);saveStatus.textContent='Bandymas išsaugotas paskyroje.';nextActions.replaceChildren();
 const nextLevel=catalog.levels.find(l=>l.id>active.level&&me?.unlocked.includes(l.id));
 if(nextLevel){saveStatus.textContent+=' '+nextLevel.id+' lygis atrakintas.';nextActions.append(button('Tęsti '+nextLevel.id+' lygį',()=>begin(getScenario(nextLevel.scenarioIds[0])),'primary'));}
 else if(!r.qualified)saveStatus.textContent+=' Šiame bandyme dar trūksta aukščiau nurodytų kriterijų.';
 notice('Bandymas išsaugotas. Atverk mokymosi kelią.');
 }catch(e){saveStatus.textContent=message(e)+' Tavo pasirinkimai išliko šiame įrenginyje.';}
 };
 actions.append(button(me?'Išsaugoti į paskyrą':'Prisijungti ir išsaugoti pažangą',me?saveCurrent:showAccount,'primary'),button('Mokymosi kelias',async()=>{if(me&&!a.synced)await syncAttempts(a.attemptId);showHome();}),button('Bandyti dar kartą',()=>begin(active)));v.append(actions,nextActions);
 if(me)queueMicrotask(saveCurrent);
}
async function syncAttempts(preferredId){
 if(!me)throw Error('sign_in_required');
 if(syncJob){try{await syncJob;}catch(e){if(!preferredId)throw e;}const preferred=local.attempts.find(a=>a.attemptId===preferredId);if(!preferredId||preferred?.synced)return 0;}
 syncJob=(async()=>{
 for(const a of local.attempts)a.level=getScenario(a.scenarioId).level;
 const outcome=await uploadPending({attempts:preferredId?local.attempts.filter(a=>a.attemptId===preferredId):local.attempts,preferredId,getUnlocked:()=>me?.unlocked||[],save:persist,submit:async a=>{
 const data=await api('/attempts',a);me.qualified=data.qualified;me.unlocked=data.unlocked;return data;
 }});
 await refresh();return outcome.count;
 })();
 try{return await syncJob;}finally{syncJob=null;}
}

function modal(title,body){$('modalBody').replaceChildren(el('h2',title),...body);$('modal').showModal();}
function showTheory(id){
 const m=methods[id],ol=el('ol',undefined,'checklist');m.steps.forEach(s=>ol.append(el('li',s)));
 const a=el('a','Metodo šaltinis');a.href=m.source;a.target='_blank';a.rel='noopener';
 modal(m.title,[ol,a,el('p','Atmintinės skaitymas nemažina įvertinimo.','muted')]);
}
function showKnowledge(){const v=setView('Žinių bazė');for(const [id,m] of Object.entries(methods)){const c=card();c.append(el('h2',m.title),button('Atverti atmintinę',()=>showTheory(id)));v.append(c);}}
const from64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const to64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function credentialJSON(c){
 if(c.toJSON)return c.toJSON();
 const r={id:c.id,rawId:to64(c.rawId),type:c.type,clientExtensionResults:c.getClientExtensionResults(),authenticatorAttachment:c.authenticatorAttachment,response:{clientDataJSON:to64(c.response.clientDataJSON)}};
 for(const key of ['attestationObject','authenticatorData','signature','userHandle'])if(c.response[key])r.response[key]=to64(c.response[key]);
 if(c.response.getTransports)r.response.transports=c.response.getTransports();return r;
}
async function authenticate(kind,name){
 if(!window.PublicKeyCredential||!navigator.credentials)throw Error('Ši naršyklė nepalaiko prieigos raktų. Demo gali tęsti be paskyros.');
 const data=await api('/auth/'+kind+'/options',name?{name}:{});
 const options=structuredClone(data.options);options.challenge=from64(options.challenge);
 let credential;
 if(kind==='register'){
 options.user.id=from64(options.user.id);options.excludeCredentials=options.excludeCredentials?.map(c=>({...c,id:from64(c.id)}));
 credential=await navigator.credentials.create({publicKey:options});
 }else{options.allowCredentials=options.allowCredentials?.map(c=>({...c,id:from64(c.id)}));credential=await navigator.credentials.get({publicKey:options});}
 const verified=await api('/auth/'+kind+'/verify',{challengeId:data.challengeId,credential:credentialJSON(credential)});
 token=verified.token;try{sessionStorage.setItem(TOKEN,token);}catch{}await refresh();showAccount();notice('Prisijungta. Ankstesnius šio įrenginio bandymus gali perkelti žemiau.');
}
function showAccount(){
 const v=setView(me?'Mano paskyra':'Išsaugok pažangą');
 if(!me){
 v.append(el('p','Pirmas lygis nemokamas ir be registracijos. Paskyra reikalinga pažangai tarp įrenginių ir kitam lygiui. Prisijungimui naudojamas tavo įrenginio prieigos raktas, patvirtinamas ekrano užraktu ar kitu įrenginio būdu.'));
 if(location.origin!==config.primaryOrigin&&!location.hostname.includes('localhost')){
 const a=el('a','Tęsti paskyrą 2rasi.com');a.href=config.primaryOrigin+'/praktika/';v.append(a,el('p','Vietiniai bandymai priklauso šiam domenui. Prieš kurdamas paskyrą išbandyk demo pagrindiniame domene.'));return;
 }
 if(!config.apiBase){v.append(el('p','Paskyrų paslauga dar neprijungta. Demo veikia be jos.','feedback'));return;}
 const form=el('form'),label=el('label','Vardas arba slapyvardis'),input=el('input');input.id='name';input.name='name';input.minLength=2;input.maxLength=60;input.required=true;input.autocomplete='nickname';label.htmlFor='name';form.append(label,input);
 const create=el('button','Sukurti paskyrą su prieigos raktu','primary');create.type='submit';form.append(create);
 form.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;create.disabled=true;try{await authenticate('register',input.value.trim());}catch(e){notice(message(e));}finally{busy=false;create.disabled=false;}};
 v.append(form,button('Jau turiu paskyrą',()=>authenticate('login')));
 v.append(el('p','Naudok sinchronizuojamą prieigos raktą arba paskyroje pridėk atsarginį. Praradus visus raktus ir prisijungimo sesijas, savitarnos atkūrimo šioje versijoje nėra.','muted'));
 }else{
 v.append(el('p',me.user.name),el('p','Atrakinti lygiai: '+me.unlocked.join(', ')));
 for(const level of catalog.levels.filter(l=>!me.unlocked.includes(l.id)))v.append(unlockCard(level));
 if(local.attempts.some(a=>!a.synced))v.append(button('Perkelti šio įrenginio bandymus',async()=>{const n=await syncAttempts();showAccount();notice('Perkelta bandymų: '+n);},'primary'));
 v.append(button('Pridėti atsarginį prieigos raktą',()=>authenticate('register',me.user.name)));
 const box=card();box.append(el('h2','Bandymų istorija'));
 for(const a of me.attempts||[]){const d=el('details');d.append(el('summary',getScenario(a.scenario_id).title+' · '+new Date(a.created_at).toLocaleDateString('lt-LT')+' · '+(a.qualified?'kriterijai įvykdyti':'praktika')));d.append(el('p',a.result.outcome));a.result.evidence.forEach(e=>d.append(evidenceRow(getScenario(a.scenario_id),e)));box.append(d);}v.append(box);
 v.append(button('Atsijungti',async()=>{await api('/auth/logout',{});token='';me=null;sessionStorage.removeItem(TOKEN);showHome();}));
 v.append(button('Ištrinti paskyrą ir jos pažangą',async()=>{if(!confirm('Negrįžtamai ištrinti paskyrą, prieigos raktų įrašus ir bandymų istoriją?'))return;await api('/account',undefined,'DELETE');token='';me=null;sessionStorage.removeItem(TOKEN);showHome();notice('Paskyra ištrinta. Vietinius bandymus gali ištrinti mokymosi kelyje.');}));
 }
}
$('home').onclick=showHome;$('knowledge').onclick=showKnowledge;$('account').onclick=showAccount;
$('privacy').onclick=()=>modal('Duomenys ir privatumas',[el('p','Demo pasirinkimai ir nebaigtas bandymas saugomi tik šios naršyklės vietinėje atmintyje. Prisijungus baigtas bandymas automatiškai išsaugomas paskyroje. Juos gali ištrinti mokymosi kelyje. Paskyrai saugomas tavo vardas arba slapyvardis, prieigos rakto viešoji dalis, prisijungimo sesijos ir tavo perkelti bandymai. Biometriniai duomenys į serverį nesiunčiami. Paskyros duomenis gali ištrinti savo paskyroje. Prisijungimo sesija šiame skirtuke galioja iki atsijungimo ar serverio nustatyto termino. Techniniai paslaugų teikėjų žurnalai gali būti saugomi pagal jų nustatymus.'),el('p','Atrakinimas remiasi tik šios platformos praktika. Jis nėra darbuotojo tinkamumo darbui ar sertifikavimo vertinimas.')]);
showHome();if(token)refresh().then(showHome).catch(e=>notice(message(e)));
