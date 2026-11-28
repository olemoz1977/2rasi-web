import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {scenarios} from '../../../praktika/content/catalog.mjs';
import {start,current,advance} from '../../../praktika/engine.mjs';
const out=process.env.SCREENSHOT_DIR||'screenshots';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844}});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:8080/praktika/');
await page.screenshot({path:out+'/00-mobile-catalog.png',fullPage:true});
assert(await page.getByRole('button',{name:'Pradėti situaciją',exact:true}).isVisible());
const cdp=await context.newCDPSession(page);
await cdp.send('WebAuthn.enable');
await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
await page.getByRole('button',{name:'Mano paskyra',exact:true}).first().click();
await page.getByLabel('Vardas arba slapyvardis').fill('Piloto dalyvis');
await page.getByRole('button',{name:'Sukurti paskyrą su prieigos raktu',exact:true}).click();
await page.getByRole('button',{name:'Pridėti atsarginį prieigos raktą',exact:true}).waitFor({timeout:30000});
await page.screenshot({path:out+'/01-account.png',fullPage:true});
const good=['talk','see_load','learner','plan','protect','align','prepare_learner','layer','explain','check','read_balanced'];
// Keep edge-coverage replays out of the account until the controlled save regressions below.
await page.route('**/attempts',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'service_error'})}));
// Exercise all reachable transition types through the actual click handlers; reuse paths to cover each edge.
for(const s of scenarios){
 const queue=[start(s)],seen=new Set(),covered=new Set(),representatives=[];
 while(queue.length){const r=queue.shift(),key=r.node+JSON.stringify(r.state);if(seen.has(key))continue;seen.add(key);if(r.ended)continue;
 for(const c of current(s,r).choices){const edge=r.node+'-'+c.id;if(!covered.has(edge)){covered.add(edge);representatives.push({path:r.history.map(h=>h.choice),choice:c,edge});}queue.push(advance(s,r,c.id));}
 }
 for(const rep of representatives){
 await page.evaluate(({scenario,path})=>{localStorage.setItem('2rasi.practice.v1',JSON.stringify({draft:{attemptId:crypto.randomUUID(),scenarioId:scenario.id,version:scenario.version,choices:path},attempts:[]}));},{scenario:{id:s.id,version:s.version},path:rep.path});
 // Level two is exercised after genuine first-level upload below; screenshot graph coverage here is level one.
 if(s.level>1)continue;
 await page.reload();await page.getByText(/^Sveikas,/).waitFor();await page.getByRole('button',{name:'Tęsti bandymą',exact:true}).click();
 await page.getByRole('button',{name:rep.choice.text,exact:true}).click();
 await page.screenshot({path:out+'/'+s.id+'-'+rep.edge+'.png',fullPage:true});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile overflow');
 }
}
await page.unroute('**/attempts');
// Reproduce an otherwise successful attempt with no workload agreement.
const blockedPath=['talk','see_load','learner','plan','protect','promise','prepare_learner','layer','explain','check','read_balanced'];
await page.evaluate(({s,path})=>localStorage.setItem('2rasi.practice.v1',JSON.stringify({draft:{attemptId:crypto.randomUUID(),scenarioId:s.id,version:s.version,choices:path.slice(0,-1)},attempts:[]})),{s:{id:scenarios[0].id,version:scenarios[0].version},path:blockedPath});
await page.reload();await page.getByText(/^Sveikas,/).waitFor();
await page.getByRole('button',{name:'Tęsti bandymą',exact:true}).click();
await page.getByRole('button',{name:scenarios[0].nodes.results.choices.find(c=>c.id==='read_balanced').text,exact:true}).click();
await page.getByText('Kitą lygį blokuoja 1 kriterijus: įgyvendinamos sąlygos.',{exact:true}).waitFor();
await page.getByRole('button',{name:'Išsaugoti į paskyrą',exact:true}).click();
await page.getByText('Bandymas išsaugotas. Atverk mokymosi kelią.',{exact:true}).waitFor();
await page.getByRole('button',{name:'Mano paskyra',exact:true}).first().click();
await page.getByRole('heading',{name:'2 lygis dar užrakintas',exact:true}).waitFor();
await page.getByText('Paskutiniame bandyme trūko: įgyvendinamos sąlygos.',{exact:true}).waitFor();
await page.screenshot({path:out+'/blocked-level-specific-reason.png',fullPage:true});
await page.getByRole('button',{name:'Pakartoti „Globėjas ir planas“',exact:true}).click();
await page.getByRole('heading',{name:'Pamainos pradžia',exact:true}).waitFor();
// Recover an already completed compatible attempt without repeating the scenario.
// A much older rejected queue item must not block it.
await page.evaluate(({s,choices})=>localStorage.setItem('2rasi.practice.v1',JSON.stringify({draft:null,attempts:[
 {attemptId:crypto.randomUUID(),scenarioId:s.id,version:'0.0.0',locale:'lt',choices,createdAt:'2026-11-27T10:00:00Z',synced:false},
 {attemptId:crypto.randomUUID(),scenarioId:s.id,version:'2.0.0',locale:'lt',choices,createdAt:'2026-11-28T10:00:00Z',synced:false}
]})),{s:{id:scenarios[0].id},choices:good});
await page.reload();await page.getByText(/^Sveikas,/).waitFor();
await page.getByText('Šiame įrenginyje jau yra tinkamas baigtas bandymas, bet jis dar neperkeltas į paskyrą. Kartoti situacijos nereikia.',{exact:true}).waitFor();
await page.getByRole('button',{name:'Išsaugoti atliktą bandymą',exact:true}).click();
await page.getByText('Pažanga atnaujinta. Gali tęsti kitą lygį.',{exact:true}).waitFor();
assert.equal(await page.getByRole('button',{name:'Pradėti situaciją',exact:true}).count(),2);
await page.screenshot({path:out+'/recovered-existing-attempt.png',fullPage:true});
// Complete a fresh attempt; no explicit Save click should be necessary.
await page.evaluate(({id,version,choices})=>localStorage.setItem('2rasi.practice.v1',JSON.stringify({draft:{attemptId:crypto.randomUUID(),scenarioId:id,version,choices:choices.slice(0,-1)},attempts:[]})),{id:scenarios[0].id,version:scenarios[0].version,choices:good});
await page.reload();await page.getByText(/^Sveikas,/).waitFor();await page.getByRole('button',{name:'Tęsti bandymą',exact:true}).click();
await page.getByRole('button',{name:scenarios[0].nodes.results.choices.find(c=>c.id==='read_balanced').text,exact:true}).click();
await page.getByText('Bandymas išsaugotas paskyroje. 2 lygis atrakintas.',{exact:true}).waitFor();
await page.getByRole('button',{name:'Tęsti 2 lygį',exact:true}).waitFor();
await page.screenshot({path:out+'/automatic-save-next-level.png',fullPage:true});
await page.getByRole('button',{name:'Mokymosi kelias',exact:true}).last().click();
assert.equal(await page.getByRole('button',{name:'Pradėti situaciją',exact:true}).count(),2);
await page.screenshot({path:out+'/02-unlocked.png',fullPage:true});
const flow=scenarios[1],queue=[start(flow)],seen=new Set(),covered=new Set();
while(queue.length){const r=queue.shift(),key=r.node+JSON.stringify(r.state);if(seen.has(key))continue;seen.add(key);if(r.ended)continue;
for(const c of current(flow,r).choices){const next=advance(flow,r,c.id),edge=r.node+'-'+c.id;if(!covered.has(edge)){covered.add(edge);
 await page.evaluate(({s,path})=>localStorage.setItem('2rasi.practice.v1',JSON.stringify({draft:{attemptId:crypto.randomUUID(),scenarioId:s.id,version:s.version,choices:path},attempts:[]})),{s:{id:flow.id,version:flow.version},path:r.history.map(h=>h.choice)});
 await page.reload();await page.getByText(/^Sveikas,/).waitFor();await page.getByRole('button',{name:'Tęsti bandymą',exact:true}).click();await page.getByRole('button',{name:c.text,exact:true}).click();
 await page.screenshot({path:out+'/'+flow.id+'-'+edge+'.png',fullPage:true});
}queue.push(next);}}
await page.setViewportSize({width:1440,height:1000});await page.getByRole('button',{name:'Mokymosi kelias',exact:true}).first().click();await page.screenshot({path:out+'/03-desktop.png',fullPage:true});
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desktop overflow');
// Re-authenticate the same real passkey; this must restore the same progress.
await page.getByRole('button',{name:'Mano paskyra',exact:true}).first().click();await page.getByRole('button',{name:'Atsijungti',exact:true}).click();
await page.getByRole('button',{name:'Mano paskyra',exact:true}).first().click();await page.getByRole('button',{name:'Jau turiu paskyrą',exact:true}).click();
await page.getByText('Atrakinti lygiai: 1, 2',{exact:true}).waitFor({timeout:30000});
await page.getByRole('button',{name:'Ištrinti paskyrą ir jos pažangą',exact:true}).click({trial:true});
assert.deepEqual(errors,[]);
await fs.writeFile(out+'/coverage.json',JSON.stringify({scenarioVersions:scenarios.map(s=>({id:s.id,version:s.version})),coverage:'One real UI transition for every reachable choice ID in both scenarios; not every combinatorial history.',auth:'Virtual passkey registration/login, actual local Worker verification, upload and persisted unlock.',layouts:[390,1440]},null,2));
await browser.close();console.log('PASS browser transitions, screenshots, WebAuthn and server progress.');
