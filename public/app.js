/* ─── Owais Smart AI Chatbot Frontend ─────────────────────────────────────────────
   app.js — Handles all UI interactions, API calls, and chat logic
─────────────────────────────────────────────────────────────────────────── */

'use strict';

// ─── State ──────────────────────────────────────────────────────────────────
const state = {
  sessionId: null,
  messageCount: 0,
  isTyping: false,
  chatStartTime: null,
  ollamaAvailable: false,
  ollamaModel: 'NLP Engine',
};

// ─── DOM References ──────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const landingPage = $('landingPage');
const chatPage = $('chatPage');
const messagesContainer = $('messagesContainer');
const messageInput = $('messageInput');
const sendBtn = $('sendBtn');
const typingIndicator = $('typingIndicator');
const charCounter = $('charCounter');
const emojiPicker = $('emojiPicker');
const chatSidebar = $('chatSidebar');

// ─── Page Navigation ─────────────────────────────────────────────────────────
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  page.classList.add('active');
  if (page === chatPage) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
}

async function launchChat() {
  showPage(chatPage);
  if (!state.sessionId) {
    await initSession();
  }
  messageInput.focus();
  checkOllamaStatus(); // check on open
}

function goToLanding() {
  showPage(landingPage);
}

// ─── Ollama Status ────────────────────────────────────────────────────────────
async function checkOllamaStatus() {
  try {
    const res = await fetch('/api/ollama-status');
    const data = await res.json();
    state.ollamaAvailable = data.available;
    state.ollamaModel = data.model || 'NLP Engine';
    updateOllamaBadge(data.available, data.model);
  } catch (e) {
    updateOllamaBadge(false, null);
  }
}

function updateOllamaBadge(available, model) {
  const badge = document.getElementById('ollamaStatusBadge');
  const engineEl = document.getElementById('engineDisplay');
  if (!badge) return;
  if (available) {
    badge.innerHTML = `<div class="status-dot pulse" style="background:#34d399"></div><span>🤖 AI: ${model || 'llama3.2'}</span>`;
    badge.style.background = 'rgba(16,185,129,0.1)';
    badge.style.borderColor = 'rgba(16,185,129,0.25)';
    badge.style.color = '#34d399';
    if (engineEl) engineEl.textContent = model || 'Ollama AI';
  } else {
    badge.innerHTML = `<div class="status-dot" style="background:#fbbf24;animation:none"></div><span>🧠 NLP Mode</span>`;
    badge.style.background = 'rgba(251,191,36,0.1)';
    badge.style.borderColor = 'rgba(251,191,36,0.25)';
    badge.style.color = '#fbbf24';
    if (engineEl) engineEl.textContent = 'NLP Engine';
  }
}

// ─── Session Init ────────────────────────────────────────────────────────────
async function initSession() {
  try {
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userInfo: { platform: 'web', userAgent: navigator.userAgent } })
    });
    const data = await res.json();
    state.sessionId = data.sessionId;
    state.chatStartTime = new Date();
    $('sessionIdDisplay').textContent = data.sessionId.substring(0, 8) + '...';
  } catch (err) {
    console.error('Session init failed:', err);
    state.sessionId = 'local-' + Date.now();
  }
}

// ─── Send Message ────────────────────────────────────────────────────────────
async function sendMessage(text) {
  const trimmed = (text || messageInput.value).trim();
  if (!trimmed || state.isTyping) return;

  messageInput.value = '';
  charCounter.textContent = '0/500';
  autoResize();

  // Hide welcome screen
  const welcome = messagesContainer.querySelector('.welcome-message');
  if (welcome) welcome.style.display = 'none';

  // Append user message
  appendMessage({ role: 'user', content: trimmed });

  // Show typing
  showTyping(true);

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: trimmed, sessionId: state.sessionId })
    });

    const data = await res.json();
    showTyping(false);

    // Simulate a short delay for natural feel
    await sleep(200);

    appendMessage({
      role: 'assistant',
      content: data.response,
      sentiment: data.sentiment,
      source: data.source,
      timestamp: data.timestamp
    });

    // Update sidebar info
    state.messageCount = Math.ceil((data.messageCount || state.messageCount + 2) / 2);
    $('msgCountSidebar').textContent = state.messageCount;
    $('engineDisplay').textContent = data.source === 'ai' ? 'Ollama AI' : data.source === 'nlp' ? 'NLP Engine' : 'Smart NLP';

  } catch (err) {
    showTyping(false);
    appendMessage({
      role: 'assistant',
      content: "⚠️ I'm having trouble connecting right now. Please check that the server is running and try again!",
      sentiment: 'neutral',
      source: 'error'
    });
  }
}

// ─── Append Message ───────────────────────────────────────────────────────────
function appendMessage({ role, content, sentiment = 'neutral', source = 'nlp', timestamp }) {
  const isBot = role === 'assistant';
  const row = document.createElement('div');
  row.className = `message-row ${isBot ? 'bot' : 'user'} sentiment-${sentiment}`;

  const time = timestamp ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                         : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Format content: convert **bold** and bullets
  const formatted = formatMessage(content);

  row.innerHTML = `
    <div class="msg-avatar ${isBot ? 'bot' : 'user-av'}">
      ${isBot ? `<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="16" fill="url(#msgGrad${Date.now()})"/><path d="M10 14h16M10 18h10M10 22h13" stroke="white" stroke-width="2" stroke-linecap="round"/><defs><linearGradient id="msgGrad${Date.now()}" x1="0" y1="0" x2="36" y2="36"><stop stop-color="#6C63FF"/><stop offset="1" stop-color="#A855F7"/></linearGradient></defs></svg>` : '👤'}
    </div>
    <div class="msg-content">
      <div class="msg-bubble ${isBot ? 'bot-bubble' : 'user-bubble'}">${formatted}</div>
      <div class="msg-meta">
        <span>${time}</span>
        ${isBot && source ? `<span class="msg-source-tag">${sourceLabel(source)}</span>` : ''}
      </div>
    </div>
  `;

  messagesContainer.appendChild(row);
  scrollToBottom();
}

function sourceLabel(source) {
  return { nlp: '🧠 NLP', ai: '🤖 AI', fallback: '💡 Smart', error: '⚠️ Error' }[source] || source;
}

function formatMessage(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n• /g, '\n<li style="list-style:none;padding:2px 0">• ')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────
function showTyping(show) {
  state.isTyping = show;
  typingIndicator.classList.toggle('show', show);
  sendBtn.disabled = show;
  if (show) scrollToBottom();
}

// ─── Scroll ──────────────────────────────────────────────────────────────────
function scrollToBottom() {
  setTimeout(() => {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }, 50);
}

// ─── Auto-resize textarea ────────────────────────────────────────────────────
function autoResize() {
  messageInput.style.height = 'auto';
  messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ─── Sidebar ─────────────────────────────────────────────────────────────────
function toggleSidebar() {
  const overlay = document.querySelector('.sidebar-overlay') || createOverlay();
  chatSidebar.classList.toggle('open');
  if (chatSidebar.classList.contains('open')) {
    overlay.style.display = 'block';
    requestAnimationFrame(() => { overlay.style.opacity = '1'; });
  } else {
    overlay.style.opacity = '0';
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
  }
}

function createOverlay() {
  const el = document.createElement('div');
  el.className = 'sidebar-overlay';
  el.style.cssText = 'opacity:0;transition:opacity 0.3s ease;';
  el.onclick = toggleSidebar;
  document.getElementById('chatPage').appendChild(el);
  return el;
}

// ─── Clear Chat ───────────────────────────────────────────────────────────────
function clearChat() {
  messagesContainer.innerHTML = `
    <div class="welcome-message">
      <div class="welcome-avatar">
        <svg viewBox="0 0 60 60" fill="none"><circle cx="30" cy="30" r="28" fill="url(#welGrad2)"/><path d="M16 24h28M16 30h18M16 36h22" stroke="white" stroke-width="2.5" stroke-linecap="round"/><circle cx="40" cy="36" r="5" fill="white" opacity="0.9"/><defs><linearGradient id="welGrad2" x1="0" y1="0" x2="60" y2="60"><stop stop-color="#6C63FF"/><stop offset="1" stop-color="#A855F7"/></linearGradient></defs></svg>
      </div>
      <h3>Chat Cleared! 🌟</h3>
      <p>Your conversation has been reset. How can I help you today?</p>
      <div class="welcome-chips">
        <button class="welcome-chip" data-msg="Hello! What can you help me with?">👋 Say Hello</button>
        <button class="welcome-chip" data-msg="What are your pricing plans?">💰 View Pricing</button>
        <button class="welcome-chip" data-msg="I need technical support">🔧 Get Support</button>
        <button class="welcome-chip" data-msg="Tell me about Owais Smart AI">🤖 About Owais Smart AI</button>
      </div>
    </div>
  `;
  state.messageCount = 0;
  $('msgCountSidebar').textContent = '0';
  attachChipListeners();
  initSession();
}

// ─── Export Chat ──────────────────────────────────────────────────────────────
function exportChat() {
  const messages = messagesContainer.querySelectorAll('.message-row');
  if (!messages.length) { alert('No messages to export!'); return; }

  let export_text = `Owais Smart AI Chat Export\n${'─'.repeat(40)}\nDate: ${new Date().toLocaleString()}\nSession: ${state.sessionId}\n${'─'.repeat(40)}\n\n`;

  messages.forEach(row => {
    const isUser = row.classList.contains('user');
    const bubble = row.querySelector('.msg-bubble');
    if (bubble) {
      const role = isUser ? 'You' : 'Owais Smart AI';
      const text = bubble.innerText;
      export_text += `[${role}]: ${text}\n\n`;
    }
  });

  const blob = new Blob([export_text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Owais Smart AI-chat-${new Date().toISOString().split('T')[0]}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ─── Emoji Picker ─────────────────────────────────────────────────────────────
function setupEmojiPicker() {
  const emojis = ['😊','😂','❤️','👋','🙏','🎉','🔥','✨','🌟','💡','👍','🙌','😍','🤔','😅','💬','📧','🔧','💰','⚡','🚀','✅','⚠️','🎯','💎'];
  const grid = emojiPicker.querySelector('.emoji-grid');
  grid.innerHTML = emojis.map(e => `<span class="emoji-item" title="${e}">${e}</span>`).join('');
  grid.querySelectorAll('.emoji-item').forEach(span => {
    span.onclick = () => {
      messageInput.value += span.textContent;
      messageInput.focus();
      updateCharCounter();
      emojiPicker.classList.remove('show');
    };
  });
}

function updateCharCounter() {
  const len = messageInput.value.length;
  charCounter.textContent = `${len}/500`;
  charCounter.style.color = len > 450 ? '#fc8181' : '';
}

// ─── Counter Animation ────────────────────────────────────────────────────────
function animateCounters() {
  const counters = document.querySelectorAll('.big-stat[data-target]');
  counters.forEach(counter => {
    const target = parseInt(counter.dataset.target);
    const duration = 2000;
    const start = performance.now();
    const update = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.floor(eased * target);
      counter.textContent = target >= 1000000 
        ? (val / 1000000).toFixed(1) + 'M' 
        : target >= 1000 
          ? val.toLocaleString() 
          : val;
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  });
}

// ─── Intersect Observer for stats ────────────────────────────────────────────
function setupIntersectionObserver() {
  const statsSection = document.getElementById('stats-section');
  if (!statsSection) return;
  let animated = false;
  const obs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      animateCounters();
    }
  }, { threshold: 0.3 });
  obs.observe(statsSection);
}

// ─── Chip Listeners ───────────────────────────────────────────────────────────
function attachChipListeners() {
  // Welcome chips
  document.querySelectorAll('.welcome-chip, .topic-chip').forEach(chip => {
    chip.onclick = () => {
      const msg = chip.dataset.msg;
      if (msg) {
        if (chip.classList.contains('topic-chip')) {
          // Close sidebar on mobile
          if (window.innerWidth < 900) toggleSidebar();
        }
        sendMessage(msg);
      }
    };
  });
}

// ─── Event Listeners ─────────────────────────────────────────────────────────
function setupEventListeners() {
  // Landing page buttons
  $('startChatBtn').onclick = launchChat;
  $('launchChatBtn').onclick = launchChat;
  $('ctaLaunchBtn').onclick = launchChat;

  // Chat controls
  $('sendBtn').onclick = () => sendMessage();
  $('menuBtn').onclick = toggleSidebar;
  $('closeSidebarBtn').onclick = toggleSidebar;
  $('clearChatBtn').onclick = clearChat;
  $('backToLandingBtn').onclick = goToLanding;
  $('exportChatBtn').onclick = exportChat;

  // Message input
  messageInput.addEventListener('input', () => {
    updateCharCounter();
    autoResize();
  });
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Emoji
  $('emojiBtn').onclick = (e) => {
    e.stopPropagation();
    emojiPicker.classList.toggle('show');
  };
  document.addEventListener('click', (e) => {
    if (!emojiPicker.contains(e.target) && e.target !== $('emojiBtn')) {
      emojiPicker.classList.remove('show');
    }
  });

  // Chip quick messages
  attachChipListeners();

  // Intersection observer for counter animation
  setupIntersectionObserver();
}

// ─── Smooth Scroll for anchor nav links ──────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  });
});

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  setupEmojiPicker();

  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
      navbar.style.background = window.scrollY > 50 
        ? 'rgba(3, 7, 18, 0.95)' 
        : 'rgba(3, 7, 18, 0.8)';
    }
  });

  console.log('%c🤖 Owais Smart AI Chatbot Loaded', 'color: #8b5cf6; font-size: 16px; font-weight: bold;');
  console.log('%cPowered by NLP + Ollama AI', 'color: #a78bfa; font-size: 13px;');
});

