(function () {
  const fabHtml = `
    <button class="chatbot-fab" id="chatbotFab" title="Portal Assistant" aria-label="Open Portal Assistant">
      <i class="fa-solid fa-comment-dots"></i>
    </button>
    <div class="chatbot-window" id="chatbotWindow">
      <div class="chatbot-header">
        <div class="chatbot-header-title">
          <i class="fa-solid fa-robot"></i> Portal Assistant
        </div>
        <div class="chatbot-header-actions">
          <button class="chatbot-fullscreen" id="chatbotFullscreen" title="Fullscreen" aria-label="Toggle chatbot fullscreen">
            <i class="fa-solid fa-expand"></i>
          </button>
          <button class="chatbot-close" id="chatbotClose" aria-label="Close Portal Assistant">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>
      <div class="chatbot-messages" id="chatbotMessages"></div>
      <div class="chatbot-input-row">
        <input type="text" id="chatbotInput" placeholder="Website niye jigges koro..." aria-label="Ask Portal Assistant" />
        <button id="chatbotSend" aria-label="Send message"><i class="fa-solid fa-paper-plane"></i></button>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', fabHtml);

  const fab = document.getElementById('chatbotFab');
  const win = document.getElementById('chatbotWindow');
  const closeBtn = document.getElementById('chatbotClose');
  const fullscreenBtn = document.getElementById('chatbotFullscreen');
  const messagesBox = document.getElementById('chatbotMessages');
  const input = document.getElementById('chatbotInput');
  const sendBtn = document.getElementById('chatbotSend');

  let history = []; // { role: 'user'|'assistant', content: '...' }

  function linkify(text) {
  const escaped = String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const urlRegex = /(https?:\/\/[^\s<>"'`]+)/g;
  return escaped.replace(urlRegex, (url) => {
    // Trailing punctuation (., ,, )) often gets caught accidentally — strip it off the link
    const trailingMatch = url.match(/[.,)]+$/);
    const trailing = trailingMatch ? trailingMatch[0] : '';
    const cleanUrl = trailing ? url.slice(0, -trailing.length) : url;
    return `<a href="${cleanUrl}" target="_blank" rel="noopener noreferrer">${cleanUrl}</a>${trailing}`;
  });
}

function addMessage(text, who) {
  const div = document.createElement('div');
  div.className = 'chatbot-msg ' + who;
  if (who === 'bot') {
    div.innerHTML = linkify(text);
  } else {
    div.innerText = text;
  }
  messagesBox.appendChild(div);
  messagesBox.scrollTop = messagesBox.scrollHeight;
}

  function openChat() {
    win.classList.add('on');
    if (messagesBox.children.length === 0) {
      addMessage('Hae! Ami portal er assistant. Website er kono feature, link, ba kivabe use korte hoy - jigges korte paro.', 'bot');
    }
    setTimeout(() => input.focus(), 50);
  }

  fab.addEventListener('click', openChat);

  closeBtn.addEventListener('click', () => {
    win.classList.remove('on');
    win.classList.remove('fullscreen');
    fullscreenBtn.innerHTML = '<i class="fa-solid fa-expand"></i>';
    fullscreenBtn.title = 'Fullscreen';
  });

  fullscreenBtn.addEventListener('click', () => {
    const isFull = win.classList.toggle('fullscreen');
    fullscreenBtn.innerHTML = isFull
      ? '<i class="fa-solid fa-compress"></i>'
      : '<i class="fa-solid fa-expand"></i>';
    fullscreenBtn.title = isFull ? 'Exit Fullscreen' : 'Fullscreen';
  });

  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    addMessage(text, 'user');
    input.value = '';
    sendBtn.disabled = true;

    const typingDiv = document.createElement('div');
    typingDiv.className = 'chatbot-msg bot';
    typingDiv.innerText = 'Likhchi...';
    messagesBox.appendChild(typingDiv);
    messagesBox.scrollTop = messagesBox.scrollHeight;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history }),
      });

      const data = await res.json();
      typingDiv.remove();

      if (!res.ok) {
        const msg = (res.status === 429 && data && data.error)
          ? data.error
          : 'Dukkhito, ekhon answer dite parlam na. Ektu pore abar try koro.';
        addMessage(msg, 'bot');
      } else {
        addMessage(data.reply, 'bot');
        history.push({ role: 'user', content: text });
        history.push({ role: 'assistant', content: data.reply });
        // history khub boro hoye gele purono gulo kete felo
        if (history.length > 12) history = history.slice(-12);
      }
    } catch (err) {
      typingDiv.remove();
      addMessage('Network problem hocche, ektu por abar try koro.', 'bot');
    } finally {
      sendBtn.disabled = false;
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
})();