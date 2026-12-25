const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'danken-ai-chats-v1';
let chats = readChats();
let activeChatId = null;
let busy = false;
let toastTimer;

function readChats() { try { const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
function saveChats() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(chats.slice(0, 30))); } catch { showToast('Browser storage is full. Your current chat still works.'); } }
function makeId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
function activeChat() { return chats.find(c => c.id === activeChatId); }
function newChat() { activeChatId = null; $('messages').replaceChildren(); $('messages').hidden = true; $('welcome').hidden = false; $('promptInput').value = ''; updateCounter(); renderHistory(); $('promptInput').focus(); closeSidebar(); }
function ensureChat() { let chat = activeChat(); if (!chat) { chat = { id: makeId(), title: 'New conversation', messages: [], updatedAt: Date.now() }; chats.unshift(chat); activeChatId = chat.id; } return chat; }
function renderHistory() {
  const list = $('historyList'); list.replaceChildren();
  if (!chats.length) { const empty = document.createElement('div'); empty.className = 'history-empty'; empty.textContent = 'Your conversations will appear here.'; list.append(empty); return; }
  chats.slice().sort((a,b) => b.updatedAt-a.updatedAt).forEach(chat => {
    const b = document.createElement('button'); b.className = 'history-item' + (chat.id === activeChatId ? ' selected' : ''); b.type = 'button';
    const icon = document.createElement('span'); icon.textContent = '◷'; icon.style.color = '#9c8af5';
    const label = document.createElement('span'); label.textContent = chat.title || 'Conversation'; b.append(icon, label); b.title = chat.title || 'Conversation'; b.addEventListener('click', () => loadChat(chat.id)); list.append(b);
  });
}
function loadChat(id) { const chat = chats.find(c => c.id === id); if (!chat) return; activeChatId = id; $('welcome').hidden = true; $('messages').hidden = false; $('messages').replaceChildren(); chat.messages.forEach(m => addMessage(m.role, m.content, m.role === 'assistant')); renderHistory(); closeSidebar(); scrollToBottom(); }
function addMessage(role, content, actions = true) {
  const container = document.createElement('article'); container.className = `message ${role}`;
  const avatar = document.createElement('div'); avatar.className = 'message-avatar'; avatar.textContent = role === 'assistant' ? 'D' : 'Y';
  const body = document.createElement('div'); body.className = 'message-body';
  if (role === 'assistant') { const name = document.createElement('div'); name.className = 'message-name'; name.textContent = 'Danken AI'; body.append(name); }
  const text = document.createElement('div'); text.className = 'message-text';
  const photoMatch = role === 'assistant' && /^\[FOUNDER_PHOTO:([1-5])\]$/.exec(content.trim());
  if (photoMatch) {
    const n = photoMatch[1];
    const img = document.createElement('img'); img.className = 'founder-chat-photo'; img.src = `/founder/chushi-danken-${n}.jpg`; img.alt = 'Chushi Danken, founder of Danken AI';
    img.loading = 'lazy'; text.append(img);
    const caption = document.createElement('p'); caption.textContent = 'Chushi Danken — Founder of Danken AI, The Head of the Table OTC1 ☝️'; text.append(caption);
  } else text.textContent = content;
  body.append(text); container.append(avatar, body); $('messages').append(container);
  if (role === 'assistant' && actions) addMessageActions(container, content);
  return container;
}
function founderPhotoForPrompt(prompt) {
  const p = prompt.toLowerCase();
  if (!/(chushi|danken|founder|tribal chief|head of the table|otc\\s*1)/i.test(p) ||
      !/(photo|picture|image|show me|see him|what does he look like|portrait)/i.test(p)) return 0;
  if (/(work|working|professional|office|business|formal)/i.test(p)) return 1;
  if (/(tribal chief|head of the table|full.?body|standing)/i.test(p)) return 2;
  if (/(casual|outdoor|outside)/i.test(p)) return 3;
  return 2;
}
function showTyping() { const el = document.createElement('article'); el.className = 'message'; el.id = 'typingIndicator'; const avatar = document.createElement('div'); avatar.className = 'message-avatar'; avatar.textContent = 'D'; const body = document.createElement('div'); body.className = 'message-body'; const name = document.createElement('div'); name.className = 'message-name'; name.textContent = 'Danken AI is thinking'; const dots = document.createElement('div'); dots.className = 'typing'; for (let i=0;i<3;i++) dots.append(document.createElement('span')); body.append(name,dots); el.append(avatar,body); $('messages').append(el); scrollToBottom(); }
function scrollToBottom() { requestAnimationFrame(() => { $('chatArea').scrollTop = $('chatArea').scrollHeight; }); }
function showToast(message) { const t = $('toast'); t.textContent = message; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
function updateCounter() { $('charCount').textContent = `${$('promptInput').value.length} / 8000`; }
function closeSidebar() { $('sidebar').classList.remove('open'); $('scrim').classList.remove('show'); }
let pendingFiles = [];
async function sendMessage(text) {
  text=text.trim(); if((!text&&!pendingFiles.length)||busy)return;
  if(text && !pendingFiles.length){
    const photo=founderPhotoForPrompt(text);
    if(photo){
      const chat=ensureChat();chat.messages.push({role:'user',content:text},{role:'assistant',content:`[FOUNDER_PHOTO:${photo}]`});
      chat.updatedAt=Date.now();if(chat.messages.filter(m=>m.role==='user').length===1)chat.title=text.slice(0,36);
      $('welcome').hidden=true;$('messages').hidden=false;addMessage('user',text,false);addMessage('assistant',`[FOUNDER_PHOTO:${photo}]`,true);
      $('promptInput').value='';updateCounter();$('promptInput').style.height='auto';$('sendButton').hidden=true;$('voiceModeButton').hidden=false;saveChats();renderHistory();scrollToBottom();return `[FOUNDER_PHOTO:${photo}]`;
    }
  }
  const images=pendingFiles.filter(f=>f.imageData).map(f=>f.imageData);
  const fileContext=pendingFiles.map(f=>`[Attached file: ${f.name}]\n${f.text||f.note||'Image supplied for visual analysis.'}`).join('\n\n');
  const combined=[text,fileContext].filter(Boolean).join('\n\n');
  const chat=ensureChat();chat.messages.push({role:'user',content:combined});chat.updatedAt=Date.now();
  if(chat.messages.filter(m=>m.role==='user').length===1)chat.title=(text||'Attached files').slice(0,36);
  $('welcome').hidden=true;$('messages').hidden=false;addMessage('user',combined,false);saveChats();renderHistory();
  pendingFiles=[];renderAttachments();$('promptInput').value='';updateCounter();$('promptInput').style.height='auto';$('sendButton').hidden=true;$('voiceModeButton').hidden=false;
  busy=true;$('sendButton').disabled=true;showTyping();let bubble=null;
  try{
    const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','Accept':'text/event-stream'},body:JSON.stringify({messages:chat.messages.slice(-14),images})});
    if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(d.error||`Request failed (${r.status})`)}
    $('typingIndicator')?.remove();bubble=addMessage('assistant','',false);const target=bubble.querySelector('.message-text');
    const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='',answer='',done=false;
    while(!done){const part=await reader.read();if(part.done)break;buffer+=decoder.decode(part.value,{stream:true});const events=buffer.split(/\r?\n\r?\n/);buffer=events.pop()||'';
      for(const event of events){for(const line of event.split(/\r?\n/)){if(!line.startsWith('data:'))continue;const raw=line.slice(5).trim();if(raw==='[DONE]'){done=true;break}if(!raw)continue;try{const obj=JSON.parse(raw);const piece=typeof obj.response==='string'?obj.response:(typeof obj.text==='string'?obj.text:'');if(piece){answer+=piece;target.textContent=answer;scrollToBottom()}}catch{}}if(done)break}
    }
    if(!answer.trim())throw new Error('The AI returned an empty answer.');
    chat.messages.push({role:'assistant',content:answer});chat.updatedAt=Date.now();saveChats();addMessageActions(bubble,answer);renderHistory();return answer;
  }catch(e){$('typingIndicator')?.remove();bubble?.remove();addMessage('assistant',`Sorry — ${e.message||'Something went wrong.'}\nYou can try again.`,true);showToast(e.message||'Request failed')}
  finally{busy=false;$('sendButton').disabled=false;$('promptInput').focus();scrollToBottom()}
}
function addMessageActions(bubble,content){
 const row=document.createElement('div');row.className='message-actions';
 const add=(label,fn)=>{const b=document.createElement('button');b.className='message-action';b.type='button';b.textContent=label;b.addEventListener('click',fn);row.append(b)};
 add('Copy',async()=>{try{await navigator.clipboard.writeText(content);showToast('Copied')}catch{showToast('Copy unavailable')}});
 add('Read aloud',()=>speakText(content));
 add('TXT',()=>downloadText(content,'danken-ai-response.txt','text/plain'));
 add('Markdown',()=>downloadText(content,'danken-ai-response.md','text/markdown'));
 add('PDF',()=>downloadPDF(content));
 add('Word',()=>downloadDOCX(content));
 bubble.querySelector('.message-body').append(row);
}
function downloadText(content,name,type){
 const blob=new Blob([content],{type:`${type};charset=utf-8`});downloadBlob(blob,name);
}
function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function downloadPDF(content){
 try{
  const JsPDF=window.jspdf?.jsPDF;if(!JsPDF)throw new Error('PDF creator did not load. Check your connection and try again.');
  const pdf=new JsPDF({unit:'pt',format:'a4'}),margin=48,width=pdf.internal.pageSize.getWidth()-margin*2;
  const lines=pdf.splitTextToSize(content,width);let y=margin;
  for(const line of lines){if(y>pdf.internal.pageSize.getHeight()-margin){pdf.addPage();y=margin}pdf.text(line,margin,y);y+=16}
  pdf.save('danken-ai-response.pdf');
 }catch(e){showToast(e.message||'PDF export failed')}
}
async function downloadDOCX(content){
 try{
  const lib=window.docx;if(!lib?.Document||!lib?.Packer)throw new Error('Word document creator did not load. Check your connection and try again.');
  const paragraphs=content.split(/\r?\n/).map(line=>new lib.Paragraph({children:[new lib.TextRun(line||' ')]}));
  const doc=new lib.Document({sections:[{properties:{},children:paragraphs}]});
  const blob=await lib.Packer.toBlob(doc);downloadBlob(blob,'danken-ai-response.docx');
 }catch(e){showToast(e.message||'Word export failed')}
}
function renderAttachments(){const box=$('attachmentPreview');if(!box)return;box.replaceChildren();box.hidden=!pendingFiles.length;pendingFiles.forEach((f,i)=>{const chip=document.createElement('span');chip.className='attachment-chip';chip.textContent=`${f.name} ×`;chip.title='Tap to remove';chip.onclick=()=>{pendingFiles.splice(i,1);renderAttachments()};box.append(chip)})}
async function extractFile(file){
 const name=file.name,ext=name.split('.').pop().toLowerCase();
 if(file.type.startsWith('image/')){
   if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use JPG, PNG, WebP or GIF images.');
   if(file.size>4*1024*1024)throw new Error('Each image must be under 4 MB for visual analysis.');
   const imageData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read this image.'));reader.readAsDataURL(file)});
   return {name,imageData,note:'Image attached for AI visual analysis.'};
 }
 if(ext==='txt'||ext==='md'||ext==='csv'||ext==='json')return {name,text:(await file.text()).slice(0,45000)};
 if(ext==='pdf'){
   if(!window.pdfjsLib)throw new Error('PDF reader did not load. Try a TXT or DOCX file.');
   const data=new Uint8Array(await file.arrayBuffer());const pdf=await pdfjsLib.getDocument({data}).promise;let text='';
   for(let i=1;i<=Math.min(pdf.numPages,25);i++){const page=await pdf.getPage(i);const c=await page.getTextContent();text+=c.items.map(x=>x.str).join(' ')+'\n'}
   return {name,text:text.slice(0,45000)||'No selectable text found. This may be a scanned PDF.'};
 }
 if(ext==='docx'){
   if(!window.mammoth)throw new Error('Word reader did not load. Try a TXT file.');
   const result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});return {name,text:result.value.slice(0,45000)};
 }
 throw new Error(`Unsupported file type: ${ext}`);
}

// OTC 1 compact composer controls
$('toolsToggle')?.addEventListener('click',()=>{
 const panel=$('extraTools'),open=panel.hidden;panel.hidden=!open;
 $('toolsToggle').setAttribute('aria-expanded',String(open));
 $('toolsToggle').classList.toggle('active',open);
});
$('promptInput')?.addEventListener('input',()=>{
 const hasText=$('promptInput').value.trim().length>0;
 $('sendButton').hidden=!hasText;
 $('voiceModeButton').hidden=hasText;
});
let noteRecorder=null,noteChunks=[];
async function transcribeBlob(blob){
 const form=new FormData();form.append('audio',blob,'voice-note.webm');
 const r=await fetch('/api/transcribe',{method:'POST',body:form});const d=await r.json();
 if(!r.ok)throw new Error(d.error||'Transcription failed');return d.text;
}
$('micButton')?.addEventListener('click',async()=>{
 if(noteRecorder?.state==='recording'){noteRecorder.stop();$('micButton').classList.remove('recording');return}
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});noteRecorder=new MediaRecorder(stream);noteChunks=[];
  noteRecorder.ondataavailable=e=>{if(e.data.size)noteChunks.push(e.data)};
  noteRecorder.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());$('voiceStatus').textContent='Transcribing voice note…';
   try{$('promptInput').value=($('promptInput').value+' '+await transcribeBlob(new Blob(noteChunks,{type:noteRecorder.mimeType||'audio/webm'}))).trim();$('promptInput').dispatchEvent(new Event('input'));updateCounter();showToast('Voice note transcribed')}
   catch(e){showToast(e.message)}finally{$('voiceStatus').textContent='';}
  };
  noteRecorder.start();$('micButton').classList.add('recording');showToast('Recording voice note — tap microphone to stop');
 }catch{showToast('Microphone permission was denied or recording is unavailable.')}
});
let voiceModeActive=false;
let speechRecognition=null;
let speechRestartTimer=null;
let voiceRequestInProgress=false;
let voiceSessionId=0;

function setVoiceMode(active,status=''){
 voiceModeActive=active;
 $('voiceModeButton').classList.toggle('recording',!!active);
 $('voiceModeButton').setAttribute('aria-label',active?'End voice conversation':'Start voice conversation');
 $('voiceModeButton').title=active?'End voice conversation':'Start voice conversation';
 $('voiceStatus').textContent=status;
}

function stopFreeVoice(message='Voice conversation ended.'){
 voiceSessionId++;
 clearTimeout(speechRestartTimer);
 speechRestartTimer=null;
 if(speechRecognition){
  speechRecognition.onresult=null;
  speechRecognition.onerror=null;
  speechRecognition.onend=null;
  try{speechRecognition.stop()}catch{}
  speechRecognition=null;
 }
 window.speechSynthesis?.cancel();
 voiceRequestInProgress=false;
 setVoiceMode(false,message);
}

function speakWithBrowser(text){
 return new Promise(resolve=>{
  if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){
   showToast('Speech playback is not supported in this browser.');
   resolve(false);return;
  }
  const clean=String(text||'').replace(/\[FOUNDER_PHOTO:[1-5]\]/g,'Chushi Danken, founder of Danken AI.').trim();
  if(!clean){resolve(true);return;}
  window.speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(clean.slice(0,4000));
  utterance.lang=navigator.language||'en-US';
  utterance.rate=1;
  utterance.pitch=1;
  utterance.onend=()=>resolve(true);
  utterance.onerror=()=>resolve(false);
  window.speechSynthesis.speak(utterance);
 });
}

function createSpeechRecognition(){
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SpeechRecognition)return null;
 const recognition=new SpeechRecognition();
 recognition.lang=navigator.language||'en-US';
 recognition.continuous=false;
 recognition.interimResults=false;
 recognition.maxAlternatives=1;
 return recognition;
}

function scheduleFreeVoiceRestart(session){
 clearTimeout(speechRestartTimer);
 if(!voiceModeActive||session!==voiceSessionId||voiceRequestInProgress)return;
 speechRestartTimer=setTimeout(()=>startListeningAgain(session),500);
}

function startListeningAgain(session){
 if(!voiceModeActive||session!==voiceSessionId||voiceRequestInProgress)return;
 const recognition=createSpeechRecognition();
 if(!recognition){stopFreeVoice('Speech recognition is unavailable in this browser.');return;}
 speechRecognition=recognition;
 recognition.onstart=()=>{
  if(session===voiceSessionId)$('voiceStatus').textContent='Listening… Speak to OTC 1.';
 };
 recognition.onresult=async event=>{
  if(session!==voiceSessionId||!voiceModeActive)return;
  const transcript=Array.from(event.results||[])
   .filter(result=>result.isFinal)
   .map(result=>result[0]?.transcript||'')
   .join(' ').trim();
  if(!transcript)return;
  voiceRequestInProgress=true;
  $('voiceStatus').textContent='OTC 1 is thinking…';
  try{
   const reply=await sendMessage(transcript);
   if(session!==voiceSessionId||!voiceModeActive)return;
   if(reply&&typeof reply==='string'&&!reply.startsWith('[FOUNDER_PHOTO:')){
    $('voiceStatus').textContent='OTC 1 is speaking…';
    await speakWithBrowser(reply);
   }else if(reply?.startsWith?.('[FOUNDER_PHOTO:')){
    await speakWithBrowser('Here is the founder photo you requested.');
   }
  }finally{
   voiceRequestInProgress=false;
   if(voiceModeActive&&session===voiceSessionId){
    $('voiceStatus').textContent='Preparing to listen…';
    scheduleFreeVoiceRestart(session);
   }
  }
 };
 recognition.onerror=event=>{
  if(session!==voiceSessionId||!voiceModeActive)return;
  if(event.error==='not-allowed'||event.error==='service-not-allowed'){
   stopFreeVoice('Microphone permission was denied. Allow microphone access and try again.');
   showToast('Allow microphone access to use voice mode.');
  }else if(event.error!=='no-speech'&&event.error!=='aborted'){
   $('voiceStatus').textContent='Speech recognition interrupted. Restarting…';
  }
 };
 recognition.onend=()=>{
  if(speechRecognition===recognition)speechRecognition=null;
  if(voiceModeActive&&session===voiceSessionId&&!voiceRequestInProgress)scheduleFreeVoiceRestart(session);
 };
 try{recognition.start()}catch{
  if(voiceModeActive&&session===voiceSessionId)scheduleFreeVoiceRestart(session);
 }
}

async function startFreeVoice(){
 if(voiceModeActive){stopFreeVoice();return;}
 if(!navigator.mediaDevices?.getUserMedia){
  showToast('Voice mode needs microphone access in a supported browser.');return;
 }
 if(!(window.SpeechRecognition||window.webkitSpeechRecognition)){
  showToast('This browser does not support speech recognition. Try Google Chrome.');return;
 }
 if(!('speechSynthesis' in window)){
  showToast('This browser does not support spoken replies.');return;
 }
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  stream.getTracks().forEach(track=>track.stop());
 }catch{
  showToast('Microphone permission was denied. Allow microphone access and try again.');return;
 }
 const session=++voiceSessionId;
 setVoiceMode(true,'Starting free voice mode…');
 showToast('Free voice mode started. Speak naturally.');
 startListeningAgain(session);
}

$('voiceModeButton')?.addEventListener('click',()=>{
 if(voiceModeActive)stopFreeVoice();
 else startFreeVoice();
});
window.addEventListener('pagehide',()=>stopFreeVoice(''));

$('attachButton')?.addEventListener('click',()=>$('fileInput').click());
$('fileInput')?.addEventListener('change',async e=>{
 for(const file of Array.from(e.target.files||[]).slice(0,5)){try{if(file.size>15*1024*1024)throw new Error('Each file must be under 15 MB.');if(file.type.startsWith('image/')&&pendingFiles.filter(f=>f.imageData).length>=3)throw new Error('Attach up to three images per message.');pendingFiles.push(await extractFile(file))}catch(err){showToast(`${file.name}: ${err.message}`)}}
 renderAttachments();e.target.value='';
});
$('imageButton')?.addEventListener('click',async()=>{
 const prompt=window.prompt('Describe the picture you want Danken AI to create:');if(!prompt?.trim())return;
 showToast('Creating your image…');try{const r=await fetch('/api/image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Image generation failed');
 $('welcome').hidden=true;$('messages').hidden=false;const article=addMessage('assistant',`Created image: ${prompt}`,false);const img=document.createElement('img');img.className='generated-image';img.src=d.image;img.alt=prompt;article.querySelector('.message-body').append(img);
 const a=document.createElement('a');a.href=d.image;a.download='danken-ai-image.png';a.textContent='Download image';a.className='message-action';article.querySelector('.message-body').append(a);showToast('Image created');
 }catch(err){showToast(err.message)}
});
let recorder=null,recordedChunks=[];
$('recordButton')?.addEventListener('click',()=>$('micButton')?.click());

async function speakText(text){try{const r=await fetch('/api/speak',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text.slice(0,1500)})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Speech unavailable');const audio=new Audio(`data:audio/mpeg;base64,${d.audio}`);await audio.play();return true}catch(e){showToast(e.message);return false}}
$('exportButton')?.addEventListener('click',()=>{
 const chat=activeChat();if(!chat?.messages?.length){showToast('No conversation to export');return}
 const content=chat.messages.map(m=>`${m.role==='user'?'You':'Danken AI'}:\n${m.content}`).join('\n\n---\n\n');
 const blob=new Blob([`# ${chat.title||'Danken AI conversation'}\n\n${content}`],{type:'text/markdown'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='danken-ai-conversation.md';a.click();URL.revokeObjectURL(url);
});

$('chatForm').addEventListener('submit', e => { e.preventDefault(); sendMessage($('promptInput').value); });
$('promptInput').addEventListener('input', () => { updateCounter(); const el = $('promptInput'); el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight,160)}px`; });
$('promptInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('chatForm').requestSubmit(); } });
document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => { $('promptInput').value = button.dataset.prompt; updateCounter(); $('promptInput').focus(); $('promptInput').style.height = 'auto'; $('promptInput').style.height = `${$('promptInput').scrollHeight}px`; }));
$('newChat').addEventListener('click', newChat); $('homeLink').addEventListener('click', newChat);
$('clearHistory').addEventListener('click', () => { if (!chats.length) return; if (confirm('Delete all saved conversations from this browser?')) { chats = []; activeChatId = null; saveChats(); newChat(); showToast('Local chat history cleared'); } });
$('openSidebar').addEventListener('click', () => { $('sidebar').classList.add('open'); $('scrim').classList.add('show'); }); $('closeSidebar').addEventListener('click', closeSidebar); $('scrim').addEventListener('click', closeSidebar);
$('aboutButton').addEventListener('click', () => $('aboutDialog').showModal()); $('closeAbout').addEventListener('click', () => $('aboutDialog').close()); $('aboutOk').addEventListener('click', () => $('aboutDialog').close());
$('shareButton').addEventListener('click', async () => { try { if (navigator.share) await navigator.share({ title: 'Danken AI', text: 'Meet Danken AI — your assistant for questions, ideas, learning, and getting things done.', url: location.href }); else { await navigator.clipboard.writeText(location.href); showToast('Website link copied'); } } catch (e) { if (e?.name !== 'AbortError') showToast('Sharing is not available here yet.'); } });
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); newChat(); } if (e.key === 'Escape') closeSidebar(); });
async function checkStatus() { try { const r = await fetch('/api/status'); const s = await r.json(); $('connectionLabel').textContent = s.ready ? `Connected · ${s.provider}` : 'AI setup needed'; $('connectionLabel').style.color = s.ready ? '#9b91c6' : '#d8a87d'; } catch { $('connectionLabel').textContent = 'Server unavailable'; } }
renderHistory(); checkStatus();
$('sendButton').hidden=!$('promptInput').value.trim();$('voiceModeButton').hidden=!!$('promptInput').value.trim();
if (chats.length) { const latest = chats.slice().sort((a,b)=>b.updatedAt-a.updatedAt)[0]; if (latest?.messages?.length) loadChat(latest.id); }
