function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}})}
export async function onRequestPost({request,env}){
 if(!env.AI||typeof env.AI.run!=='function')return json({error:'Workers AI binding AI is not configured.'},503);
 const form=await request.formData().catch(()=>null);const file=form?.get('audio');
 if(!file||typeof file.arrayBuffer!=='function')return json({error:'Choose or record an audio file first.'},400);
 if(file.size>20*1024*1024)return json({error:'Audio must be smaller than 20 MB.'},413);
 try{
  const result=await env.AI.run('@cf/openai/whisper',{audio:[...new Uint8Array(await file.arrayBuffer())]});
  const transcript=String(result?.text||'').trim();if(!transcript)return json({error:'No speech was detected.'},422);
  return json({text:transcript});
 }catch{return json({error:'Transcription is unavailable. Check that the Whisper model is enabled and that the recording format is supported.'},502)}
}
