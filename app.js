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
  const container = document.createElement('article');
  container.className = `message ${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'assistant' ? 'D' : 'Y';

  const body = document.createElement('div');
  body.className = 'message-body';

  if (role === 'assistant') {
    const name = document.createElement('div');
    name.className = 'message-name';
    name.textContent = 'Danken AI';
    body.append(name);
  }

  const text = document.createElement('div');
  text.className = 'message-text';

  const photoMatch = role === 'assistant' &&
    /^\[FOUNDER_PHOTO:([1-5])\]$/.exec(content.trim());

  if (photoMatch) {
    if (!document.getElementById('founder-photo-loader-styles')) {
      const loaderStyle = document.createElement('style');
      loaderStyle.id = 'founder-photo-loader-styles';
      loaderStyle.textContent = `
        .founder-photo-card{width:100%;max-width:520px}
        .founder-photo-loader{width:100%;height:clamp(230px,58vw,360px);min-height:230px;background:#050505;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:17px;border-radius:14px;overflow:hidden;box-sizing:border-box;padding:20px}
        .founder-photo-loading-logo{font-size:clamp(58px,15vw,112px);font-weight:950;line-height:1;letter-spacing:-.075em;white-space:nowrap;background:linear-gradient(110deg,#ff3d5a 0%,#ff9a35 22%,#ffe45e 42%,#38e0b5 62%,#4b9cff 82%,#c477ff 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:otcLogoFlow 2.2s linear infinite,otcLogoFloat 2.8s ease-in-out infinite;transform-origin:center;will-change:transform;max-width:100%}
        @keyframes otcLogoFlow{to{background-position:220% 0}}
        @keyframes otcLogoFloat{0%,100%{transform:translateY(0) rotate(-1deg) scale(1)}50%{transform:translateY(-13px) rotate(1deg) scale(1.035)}}
        .founder-photo-progress-label{color:#fff;font-size:14px;font-weight:600;letter-spacing:.08em;font-variant-numeric:tabular-nums}
        .founder-photo-progress-track{width:68%;height:5px;background:#242424;border-radius:99px;overflow:hidden}
        .founder-photo-progress-bar{height:100%;width:0;background:#8b7bff;border-radius:99px;transition:width .08s linear}
        .founder-chat-photo{display:block;max-width:100%;height:auto;max-height:520px;object-fit:contain;border-radius:14px;cursor:zoom-in}
      `;
      document.head.append(loaderStyle);
    }
    const n = photoMatch[1];
    const imageUrl = `/founder/chushi-danken-${n}.jpg`;
    const photoCard = document.createElement('div');
    photoCard.className = 'founder-photo-card';

    const loader = document.createElement('div');
    loader.className = 'founder-photo-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-live', 'polite');
    const logo = document.createElement('div');
    logo.className = 'founder-photo-loading-logo';
    logo.textContent = 'OTC-1';
    const progressLabel = document.createElement('div');
    progressLabel.className = 'founder-photo-progress-label';
    progressLabel.textContent = '0%';
    const progressTrack = document.createElement('div');
    progressTrack.className = 'founder-photo-progress-track';
    const progressBar = document.createElement('div');
    progressBar.className = 'founder-photo-progress-bar';
    progressTrack.append(progressBar);
    loader.append(logo, progressLabel, progressTrack);
    photoCard.append(loader);

    const img = document.createElement('img');
    img.className = 'founder-chat-photo';
    img.alt = 'Chushi Danken, founder of Danken AI';
    img.loading = 'eager';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Enlarge founder photograph');
    img.hidden = true;

    const heading = document.createElement('h3');
    heading.textContent = 'CHUSHI DANKEN (DC)';
    heading.hidden = true;
    const bio = document.createElement('p');
    bio.hidden = true;
    bio.textContent =
      'Chushi Danken, popularly known as DC, OTC1, The Tribal Chief and The Head of the Table, is the founder of Danken AI and the creator behind Smoke Sounds. He is a digital creator and technology enthusiast focused on building digital platforms, AI experiences and creative projects.';
    const identity = document.createElement('p');
    identity.hidden = true;
    identity.textContent =
      'Founder of Danken AI • Smoke Sounds • OTC1 ☝️';

    let resolvePhotoReady;
    photoCard._readyPromise = new Promise(resolve => { resolvePhotoReady = resolve; });
    const revealPhoto = () => {
      let progress = 0;
      const started = performance.now();
      const duration = 5000;
      const animate = (now) => {
        progress = Math.min(99, Math.floor(((now - started) / duration) * 100));
        progressLabel.textContent = `${progress}%`;
        progressBar.style.width = `${progress}%`;
        if (progress < 99) requestAnimationFrame(animate);
        else {
          progressLabel.textContent = '100%';
          progressBar.style.width = '100%';
          setTimeout(() => {
            loader.remove();
            img.hidden = false;
            photoCard.append(img);
            heading.hidden = false;
            bio.hidden = false;
            identity.hidden = false;
            resolvePhotoReady();
            scrollToBottom();
          }, 180);
        }
      };
      requestAnimationFrame(animate);
    };

    const preloader = new Image();
    preloader.onload = () => { img.src = imageUrl; revealPhoto(); };
    preloader.onerror = () => {
      progressLabel.textContent = 'Image unavailable';
      progressTrack.hidden = true;
      heading.hidden = false;
      bio.hidden = false;
      identity.hidden = false;
      resolvePhotoReady();
    };
    preloader.src = imageUrl;

    const openViewer = () => openFounderPhotoViewer(imageUrl, img.alt);
    img.addEventListener('click', openViewer);
    img.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openViewer();
      }
    });

    text.append(photoCard, heading, bio, identity);
    requestAnimationFrame(scrollToBottom);
  } else {
    text.textContent = content;
  }

  body.append(text);
  container.append(avatar, body);
  $('messages').append(container);

  if (role === 'assistant' && actions) {
    addMessageActions(container, content);
  }

  return container;
}


let founderViewerInstalled = false;
function openFounderPhotoViewer(imageUrl, altText) {
  if (!founderViewerInstalled) {
    const style = document.createElement('style');
    style.id = 'founder-photo-viewer-styles';
    style.textContent = `
      .founder-photo-loader{width:min(100%,520px);height:clamp(230px,58vw,360px);min-height:230px;background:#050505;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:17px;border-radius:14px;overflow:hidden;box-sizing:border-box;padding:20px}
      .founder-photo-loading-logo{font-size:clamp(58px,15vw,112px);font-weight:950;line-height:1;letter-spacing:-.075em;white-space:nowrap;background:linear-gradient(110deg,#ff3d5a 0%,#ff9a35 22%,#ffe45e 42%,#38e0b5 62%,#4b9cff 82%,#c477ff 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:otcLogoFlow 2.2s linear infinite,otcLogoFloat 2.8s ease-in-out infinite;text-shadow:0 0 28px rgba(112,104,255,.14);transform-origin:center;will-change:transform;max-width:100%}
      @keyframes otcLogoFlow{to{background-position:220% 0}}
      @keyframes otcLogoFloat{0%,100%{transform:translateY(0) rotate(-1deg) scale(1)}50%{transform:translateY(-13px) rotate(1deg) scale(1.035)}}
      .founder-photo-progress-label{color:#fff;font-size:14px;font-weight:600;letter-spacing:.08em;font-variant-numeric:tabular-nums}
      .founder-photo-progress-track{width:68%;height:5px;background:#242424;border-radius:99px;overflow:hidden}
      .founder-photo-progress-bar{height:100%;width:0;background:#8b7bff;border-radius:99px;transition:width .08s linear}
      .founder-chat-photo{display:block;max-width:100%;height:auto;max-height:520px;object-fit:contain;border-radius:14px;cursor:zoom-in}
      .founder-photo-viewer{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;gap:16px}
      .founder-photo-viewer[hidden]{display:none}
      .founder-photo-viewer img{max-width:100%;max-height:78vh;object-fit:contain;border-radius:10px}
      .founder-photo-viewer-actions{display:flex;align-items:center;gap:12px}
      .founder-photo-viewer button,.founder-photo-viewer a{border:0;border-radius:999px;padding:12px 18px;font:inherit;font-weight:600;text-decoration:none;cursor:pointer}
      .founder-photo-download{background:#8b7bff;color:#fff}.founder-photo-close{background:#292929;color:#fff}
    `;
    document.head.append(style);
    founderViewerInstalled = true;
  }
  let viewer = document.getElementById('founderPhotoViewer');
  if (!viewer) {
    viewer = document.createElement('div');
    viewer.id = 'founderPhotoViewer';
    viewer.className = 'founder-photo-viewer';
    viewer.hidden = true;
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-label', 'Founder photograph');
    const large = document.createElement('img');
    large.id = 'founderPhotoViewerImage';
    const actions = document.createElement('div');
    actions.className = 'founder-photo-viewer-actions';
    const download = document.createElement('a');
    download.id = 'founderPhotoDownload';
    download.className = 'founder-photo-download';
    download.textContent = 'Download picture';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'founder-photo-close';
    close.textContent = 'Close';
    close.addEventListener('click', () => { viewer.hidden = true; });
    viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.hidden = true; });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !viewer.hidden) viewer.hidden = true; });
    actions.append(download, close);
    viewer.append(large, actions);
    document.body.append(viewer);
  }
  const large = document.getElementById('founderPhotoViewerImage');
  const download = document.getElementById('founderPhotoDownload');
  large.src = imageUrl;
  large.alt = altText;
  download.href = imageUrl;
  download.download = 'chushi-danken-founder.jpg';
  viewer.hidden = false;
}

let lastFounderPhoto = 0;

function founderPhotoForPrompt(prompt) {
  const p = String(prompt || '').toLowerCase();

  const mentionsFounder =
    /\botc\s*1\b|\bsmoke sounds\b|\bthe tribal chief\b|\btribal chief\b|\bchushi danken\b|\bdanken\b|\bfounder\b|\bhead of the table\b|\bdc\b/i.test(p);

  if (!mentionsFounder) return 0;

  let photo;

  if (/\b(work|working|professional|office|business|formal)\b/i.test(p)) {
    photo = 1;
  } else if (/\b(tribal chief|head of the table|standing|full body)\b/i.test(p)) {
    photo = 2;
  } else if (/\b(casual|outdoor|outside)\b/i.test(p)) {
    photo = 3;
  } else {
    const choices = [1, 2, 3, 4, 5].filter(
      n => n !== lastFounderPhoto
    );

    photo = choices[Math.floor(Math.random() * choices.length)];
  }

  lastFounderPhoto = photo;
  return photo;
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
      const chat=ensureChat();
      const founderToken=`[FOUNDER_PHOTO:${photo}]`;
      chat.messages.push({role:'user',content:text},{role:'assistant',content:founderToken});
      chat.updatedAt=Date.now();
      if(chat.messages.filter(m=>m.role==='user').length===1)chat.title=text.slice(0,36);
      $('welcome').hidden=true;$('messages').hidden=false;
      addMessage('user',text,false);
      $('promptInput').value='';updateCounter();$('promptInput').style.height='auto';
      $('promptInput').blur();$('sendButton').hidden=true;$('voiceModeButton').hidden=false;
      saveChats();renderHistory();

      // For the exact prompt "DC", show the founder photo and type the bio gradually.
      if(/^\s*dc\s*[.!?]*$/i.test(text)){
        busy=true;$('sendButton').disabled=true;showTyping();
        await new Promise(resolve=>setTimeout(resolve,750));
        $('typingIndicator')?.remove();
        const founderBubble=addMessage('assistant',founderToken,true);
        const photoCard=founderBubble.querySelector('.founder-photo-card');
        if(photoCard?._readyPromise) await photoCard._readyPromise;
        const bio=founderBubble.querySelector('.message-text p');
        if(bio){
          const fullBio=bio.textContent;bio.textContent='';
          for(let i=0;i<fullBio.length;i++){
            bio.textContent+=fullBio[i];
            if(i%3===0)await new Promise(resolve=>setTimeout(resolve,28));
          }
        }
        busy=false;$('sendButton').disabled=false;scrollToBottom();
      }else{
        addMessage('assistant',founderToken,true);
      }
      return founderToken;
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
  finally{busy=false;$('sendButton').disabled=false;$('promptInput').blur();scrollToBottom()}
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
let voiceModeActive=false,voiceRecorder=null,voiceStream=null,voiceChunks=[];
function setVoiceMode(active,status=''){
 voiceModeActive=active;$('voiceModeButton').classList.toggle('recording',!!active);
 $('voiceModeButton').setAttribute('aria-label',active?'Stop recording':'Start voice conversation');
 $('voiceStatus').textContent=status;
}
async function startVoiceTurn(){
 try{
  voiceStream=await navigator.mediaDevices.getUserMedia({audio:true});
  voiceRecorder=new MediaRecorder(voiceStream);voiceChunks=[];
  voiceRecorder.ondataavailable=e=>{if(e.data.size)voiceChunks.push(e.data)};
  voiceRecorder.onstop=async()=>{
   voiceStream?.getTracks().forEach(t=>t.stop());voiceStream=null;
   $('voiceStatus').textContent='Transcribing your message…';
   try{
    const transcript=await transcribeBlob(new Blob(voiceChunks,{type:voiceRecorder.mimeType||'audio/webm'}));
    $('voiceStatus').textContent='OTC 1 is thinking…';
    const answer=await sendMessage(transcript);
    if(answer && !answer.startsWith('[FOUNDER_PHOTO:')){$('voiceStatus').textContent='OTC 1 is speaking…';await speakText(answer);}
    $('voiceStatus').textContent='Tap the blue button to speak again';
   }catch(e){showToast(e.message);$('voiceStatus').textContent='Tap the blue button to try again';}
  };
  voiceRecorder.start();setVoiceMode(true,'Listening — tap the blue button when you finish speaking');
 }catch{setVoiceMode(false,'');showToast('Allow microphone access to use voice conversation.')}
}
$('voiceModeButton')?.addEventListener('click',()=>{
 if(voiceModeActive){
  setVoiceMode(false,'Processing your voice message…');
  if(voiceRecorder?.state==='recording')voiceRecorder.stop();
  return;
 }
 startVoiceTurn();
});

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
