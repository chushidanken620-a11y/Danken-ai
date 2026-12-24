function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}})}
export async function onRequestPost({request,env}){
 if(!env.AI||typeof env.AI.run!=='function')return json({error:'Workers AI binding AI is not configured.'},503);
 let body;try{body=await request.json()}catch{return json({error:'Invalid request.'},400)}
 const prompt=String(body.prompt||'').trim();if(!prompt||prompt.length>2048)return json({error:'Enter an image prompt of up to 2,048 characters.'},400);
 try{
  const result=await env.AI.run('@cf/black-forest-labs/flux-1-schnell',{prompt});
  const image=typeof result?.image==='string'?result.image:'';
  if(!image||!/^[A-Za-z0-9+/=]+$/.test(image))return json({error:'The image model returned no usable image. Check model availability.'},502);
  return json({image:`data:image/jpeg;base64,${image}`});
 }catch{return json({error:'Image generation failed. Check that FLUX.1 schnell is available to your Workers AI account.'},502)}
}
