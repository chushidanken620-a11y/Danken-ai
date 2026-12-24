function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}})}
export async function onRequestPost({request,env}){
 if(!env.AI||typeof env.AI.run!=='function')return json({error:'Workers AI binding AI is not configured.'},503);
 const body=await request.json().catch(()=>({}));const text=String(body.text||'').trim();
 if(!text||text.length>1500)return json({error:'Enter up to 1,500 characters to speak.'},400);
 try{
  const audio=await env.AI.run('@cf/deepgram/aura-2-en',{text,speaker:'luna',encoding:'mp3'});
  let bytes;
  if(audio instanceof ReadableStream)bytes=new Uint8Array(await new Response(audio).arrayBuffer());
  else if(audio instanceof ArrayBuffer)bytes=new Uint8Array(audio);
  else if(ArrayBuffer.isView(audio))bytes=new Uint8Array(audio.buffer,audio.byteOffset,audio.byteLength);
  else if(audio?.audio instanceof ReadableStream)bytes=new Uint8Array(await new Response(audio.audio).arrayBuffer());
  else if(typeof audio?.audio==='string')return json({audio:audio.audio});
  else return json({error:'The speech model returned no audio.'},502);
  let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return json({audio:btoa(binary)});
 }catch{return json({error:'Speech generation failed. Check that Deepgram Aura-2 is available to your Workers AI account.'},502)}
}
