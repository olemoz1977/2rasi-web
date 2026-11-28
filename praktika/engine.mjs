// Shared deterministic engine. The browser previews; the API replays and verifies.
export const ENGINE_VERSION='1.0.1';
export function read(state,path){return path.split('.').reduce((o,k)=>o?.[k],state);}
export function condition(expr,state){
 if(!expr)return true;
 const [op,...a]=expr;
 if(op==='and')return a.every(e=>condition(e,state));
 if(op==='or')return a.some(e=>condition(e,state));
 if(op==='not')return !condition(a[0],state);
 const v=read(state,a[0]);
 if(op==='eq')return v===a[1];
 if(op==='gte')return Number(v)>=a[1];
 if(op==='lt')return Number(v)<a[1];
 throw Error('Unknown condition '+op);
}
export function start(scenario){return {scenarioId:scenario.id,version:scenario.version,node:scenario.start,state:structuredClone(scenario.initial),history:[],ended:false};}
export function current(scenario,run){
 const node=scenario.nodes[run.node];if(!node)throw Error('Unknown node');
 return {...node,body:node.bodyCases?.find(c=>condition(c.when,run.state))?.text??node.body,
 choices:node.choices.filter(c=>condition(c.when,run.state))};
}
export function advance(scenario,run,id){
 if(run.ended)throw Error('Attempt already ended');
 const node=current(scenario,run),choice=node.choices.find(c=>c.id===id);
 if(!choice)throw Error('Choice unavailable');
 const next=structuredClone(run);
 for(const [key,value] of Object.entries(choice.set||{}))next.state[key]=value;
 for(const [key,value] of Object.entries(choice.add||{}))next.state[key]=(next.state[key]||0)+value;
 next.history.push({node:run.node,choice:id});
 next.node=choice.nextCases?.find(c=>condition(c.when,next.state))?.next??choice.next;
 if(!next.node||!scenario.nodes[next.node])throw Error('Broken transition');
 next.ended=!!scenario.nodes[next.node].terminal;
 if(next.history.length>100)throw Error('Attempt too long');
 return next;
}
export function replay(scenario,events){
 if(!Array.isArray(events)||events.length>100)throw Error('Invalid history');
 return events.reduce((r,e)=>advance(scenario,r,typeof e==='string'?e:e.choice),start(scenario));
}
export function result(scenario,run){
 if(!run.ended)throw Error('Incomplete attempt');
 const evidence=scenario.criteria.map(c=>({id:c.id,label:c.label,met:condition(c.when,run.state),feedback:condition(c.when,run.state)?c.success:(c.improveCases?.find(x=>condition(x.when,run.state))?.text??c.improve),required:scenario.required.includes(c.id),decisions:run.history.filter(h=>(c.decisionNodes||[]).includes(h.node)).map(h=>({node:h.node,choice:h.choice}))}));
 return {completed:true,qualified:evidence.filter(e=>scenario.required.includes(e.id)).every(e=>e.met),critical:!!run.state.unsafe,
 outcome:scenario.outcomes.find(o=>condition(o.when,run.state))?.text||scenario.nodes[run.node].body,
 evidence,engineVersion:ENGINE_VERSION};
}
export function unlockedLevels(catalog,qualifiedIds){
 const set=new Set(qualifiedIds);
 return catalog.levels.filter(l=>l.prerequisites.every(id=>set.has(id))).map(l=>l.id);
}
export function validateScenario(s){
 const keys=new Set(Object.keys(s.nodes));
 if(!keys.has(s.start))throw Error('Missing start');
 for(const [id,n] of Object.entries(s.nodes)){
 if(!n.title||!n.body||!Array.isArray(n.choices))throw Error('Invalid node '+id);
 for(const c of n.choices){if(!c.id||!c.text)throw Error('Invalid choice');for(const dest of [c.next,...(c.nextCases||[]).map(x=>x.next)].filter(Boolean))if(!keys.has(dest))throw Error('Invalid target '+dest);}
 }
 return true;
}
