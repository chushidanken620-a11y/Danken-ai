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
    const n = photoMatch[1];

    const img = document.createElement('img');
    img.className = 'founder-chat-photo';
    img.src = `/founder/chushi-danken-${n}.jpg`;
    img.alt = 'Chushi Danken, founder of Danken AI';
    img.loading = 'lazy';

    const heading = document.createElement('h3');
    heading.textContent = 'CHUSHI DANKEN (DC)';

    const bio = document.createElement('p');
    bio.textContent =
      'Chushi Danken, popularly known as DC, OTC1, The Tribal Chief and The Head of the Table, is the founder of Danken AI and the creator behind Smoke Sounds. He is a digital creator and technology enthusiast focused on building digital platforms, AI experiences and creative projects.';

    const identity = document.createElement('p');
    identity.textContent =
      'Founder of Danken AI • Smoke Sounds • OTC1 ☝️';

    text.append(img, heading, bio, identity);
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


// FOUNDER RECOGNITION AND PHOTO ROTATION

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
