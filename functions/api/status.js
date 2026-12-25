export async function onRequestGet({env}){
 const ready=Boolean(env.AI&&typeof env.AI.run==='function');
 return new Response(JSON.stringify({name:'Danken AI',ready,provider:ready?'Cloudflare Workers AI':'Setup needed',features:{chat:ready,imageGeneration:ready,vision:ready,transcription:ready,speech:ready,liveVoice:Boolean(env.OPENAI_API_KEY),attachments:true,documentExport:true,conversationExport:true}}),{headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
}
