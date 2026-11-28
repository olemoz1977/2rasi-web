import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,current,advance,replay,result,unlockedLevels,validateScenario} from '../../../praktika/engine.mjs';
import {scenarios,catalog,getScenario} from '../../../praktika/content/catalog.mjs';
const mentorGood=['talk','see_load','learner','plan','protect','align','prepare_learner','layer','explain','check','read_balanced'];
test('qualified mentor unlocks the next level, never a mere completion',()=>{
 const s=getScenario('mentor-capacity'),r=replay(s,mentorGood);
 assert(result(s,r).qualified);assert.deepEqual(unlockedLevels(catalog,[]),[1]);
 assert.deepEqual(unlockedLevels(catalog,['mentor-capacity']),[1,2]);
 const poor=replay(s,['press','keep_pressure','decide_now','solo','finish']);
 assert(!result(s,poor).qualified);
});
test('deferral changes narrative and has its own complete route',()=>{
 const s=getScenario('mentor-capacity'),r=replay(s,['talk','see_load','learner','plan','defer','confirm']);
 assert.match(current(s,r).body,/Kita sutarta pamaina/);
 const end=['prepare_learner','layer','explain','check','read_balanced'].reduce((r,id)=>advance(s,r,id),r);
 assert(result(s,end).qualified);
});
test('pressure is preserved and repair remains observable',()=>{
 const s=getScenario('mentor-capacity');
 let r=replay(s,['press','keep_pressure','decide_now','protect','align','prepare_learner','layer','explain','check','read_balanced']);
 assert(!result(s,r).evidence.find(e=>e.id==='relationship').met);
 r=replay(s,['press','repair','learner','plan','protect','align','prepare_learner','layer','explain','check','read_balanced']);
 assert(result(s,r).evidence.find(e=>e.id==='relationship').met);
});
test('server replay rejects unavailable choices, incomplete and forged histories',()=>{
 const s=getScenario('mentor-capacity');
 assert.throws(()=>replay(s,['read_balanced']));
 assert.throws(()=>result(s,start(s)));
 assert.throws(()=>replay(s,[...mentorGood,'talk']));
});
test('PDCA requires evidence and a comparison, not just greater quantity',()=>{
 const s=getScenario('packing-flow');
 const good=['observe','join','supply','baseline','small','balanced','continue','stabilize'];
 assert(result(s,replay(s,good)).qualified);
 const weak=['speed','pace','yesterday','permanent','output','win','announce'];
 assert(!result(s,replay(s,weak)).qualified);
});
test('every reachable choice can reach an ending; results are defined for every reachable terminal',()=>{
 for(const s of scenarios){
 validateScenario(s);const queue=[start(s)],seen=new Set(),edges=new Set();let ends=0;
 while(queue.length){const r=queue.pop(),key=r.node+JSON.stringify(r.state);if(seen.has(key))continue;seen.add(key);
 if(r.ended){assert.equal(typeof result(s,r).qualified,'boolean');ends++;continue;}
 const n=current(s,r);assert(n.choices.length,'dead end '+r.node);
 for(const c of n.choices){edges.add(r.node+':'+c.id);queue.push(advance(s,r,c.id));}
 }
 assert(ends>0);for(const [id,n] of Object.entries(s.nodes))for(const c of n.choices)assert(edges.has(id+':'+c.id),'unreachable '+id+':'+c.id);
 }
});

test('missing workload agreement blocks next level with precise decision evidence',()=>{
 const s=getScenario('mentor-capacity'),run=replay(s,['talk','see_load','learner','plan','protect','promise','prepare_learner','layer','explain','check','read_balanced']);
 const r=result(s,run),missing=r.evidence.filter(e=>e.required&&!e.met);
 assert.equal(r.qualified,false);assert.deepEqual(missing.map(e=>e.id),['conditions']);
 assert.match(missing[0].feedback,/patvirtinai pradinę užduotį/);
 assert.deepEqual(missing[0].decisions.map(e=>e.choice),['protect','promise']);
 assert(!r.outcome.includes('Darbų eiliškumas suderintas'));
 assert.deepEqual(unlockedLevels(catalog,[]),[1]);
});
