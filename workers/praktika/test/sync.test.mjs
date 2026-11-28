import {test} from 'node:test';
import assert from 'node:assert/strict';
import {uploadPending} from '../../../praktika/sync.mjs';
test('latest successful attempt uploads even when an old attempt is rejected',async()=>{
 const attempts=[{attemptId:'old',level:1,createdAt:'2026-11-28'},{attemptId:'new',level:1,createdAt:'2026-11-29'}],calls=[];
 const r=await uploadPending({attempts,preferredId:'new',getUnlocked:()=>[1],submit:async a=>{calls.push(a.attemptId);if(a.attemptId==='old')throw Error('scenario_version_changed');return {result:{qualified:true}};}});
 assert.deepEqual(calls,['new','old']);assert.equal(attempts[1].synced,true);assert.equal(attempts[0].synced,undefined);assert.equal(r.count,1);
});
test('a rejected old attempt does not stop the rest of the queue without a preferred attempt',async()=>{
 const attempts=[{attemptId:'old',level:1,createdAt:'z'},{attemptId:'new',level:1,createdAt:'a'}];
 const r=await uploadPending({attempts,getUnlocked:()=>[1],submit:async a=>{if(a.attemptId==='old')throw Error('scenario_version_changed');return {result:{qualified:true}};}});
 assert.equal(r.count,1);assert(attempts[1].synced);
});
test('failed current save is visible and does not mark the attempt as synced',async()=>{
 const attempts=[{attemptId:'new',level:1}];
 await assert.rejects(uploadPending({attempts,preferredId:'new',getUnlocked:()=>[1],submit:async()=>{throw Error('service_error');}}),/service_error/);
 assert.equal(attempts[0].synced,undefined);assert.equal(attempts[0].syncError,'service_error');
});
