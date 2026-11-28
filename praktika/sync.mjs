// Failed legacy attempts must never prevent a newer completed attempt from uploading.
export async function uploadPending({attempts,preferredId,submit,getUnlocked,save=()=>{}}){
 const ordered=attempts.filter(a=>!a.synced).sort((a,b)=>Number(b.attemptId===preferredId)-Number(a.attemptId===preferredId)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
 const failures=[];let count=0;
 for(const a of ordered){
 if(!getUnlocked().includes(a.level))continue;
 try{
 const data=await submit(a);
 a.synced=true;a.syncError=null;a.serverResult=data.result;count++;save();
 }catch(e){
 a.syncError=e.message||'service_error';save();failures.push({attemptId:a.attemptId,error:e});
 if(['session_expired','sign_in_required'].includes(e.message))break;
 }
 }
 const preferred=attempts.find(a=>a.attemptId===preferredId);
 if(preferred&&!preferred.synced){
 const error=failures.find(f=>f.attemptId===preferredId)?.error||Error('save_not_confirmed');throw error;
 }
 if(!count&&failures.some(f=>!['scenario_version_changed','invalid_history'].includes(f.error.message)))throw failures.find(f=>!['scenario_version_changed','invalid_history'].includes(f.error.message)).error;
 return {count,failures:failures.map(f=>({attemptId:f.attemptId,error:f.error.message}))};
}
