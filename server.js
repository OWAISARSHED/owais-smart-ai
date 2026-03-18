require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// ─── Ollama State ─────────────────────────────────────────────────────────────
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';
let ollamaAvailable = false;
let ollamaModel = OLLAMA_MODEL;

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── In-Memory Session Store ─────────────────────────────────────────────────
const sessions = {};

// ─── NLP Intent Classifier ───────────────────────────────────────────────────
const intents = [
  {
    tag: 'greeting',
    patterns: ['hello', 'hi', 'hey', 'good morning', 'good evening', 'howdy', 'greetings', 'sup', 'what\'s up'],
    responses: [
      "Hello! 👋 Welcome to HexSoft Support. How can I assist you today?",
      "Hi there! 😊 I'm Owais Smart AI, your virtual support assistant. What can I help you with?",
      "Hey! Great to see you. I'm here to help with any questions or concerns you have!"
    ]
  },
  {
    tag: 'farewell',
    patterns: ['bye', 'goodbye', 'see you', 'later', 'take care', 'farewell', 'good night', 'exit', 'quit'],
    responses: [
      "Goodbye! 👋 Have a wonderful day! Don't hesitate to come back if you need help.",
      "See you soon! 😊 It was a pleasure assisting you. Take care!",
      "Farewell! If you need anything else, we're always here for you. Have a great day!"
    ]
  },
  {
    tag: 'thanks',
    patterns: ['thank you', 'thanks', 'appreciate it', 'that helps', 'perfect', 'great', 'awesome', 'wonderful'],
    responses: [
      "You're welcome! 😊 Is there anything else I can help you with?",
      "Happy to help! Let me know if you have any other questions.",
      "Anytime! 🌟 Your satisfaction is our priority. Anything else?"
    ]
  },
  {
    tag: 'pricing',
    patterns: ['price', 'cost', 'pricing', 'how much', 'fee', 'plan', 'subscription', 'payment', 'billing', 'charge'],
    responses: [
      "💰 Our pricing plans are:\n\n• **Starter** – $9/month (5 users, basic features)\n• **Professional** – $29/month (25 users, advanced NLP)\n• **Enterprise** – $99/month (Unlimited users, full AI suite)\n\nWould you like more details on any specific plan?",
      "We offer flexible pricing to suit all needs! 📊\n\n• **Free Trial** – 14 days, no credit card needed\n• **Starter** – $9/mo\n• **Pro** – $29/mo\n• **Enterprise** – Custom pricing\n\nShall I connect you with our sales team?"
    ]
  },
  {
    tag: 'features',
    patterns: ['feature', 'what can you do', 'capabilities', 'what do you offer', 'services', 'help with', 'able to'],
    responses: [
      "✨ Here's what Owais Smart AI can do for you:\n\n• 🤖 24/7 Customer Support\n• 💬 Multi-language conversations\n• 📊 Analytics & Insights\n• 🔗 API & Webhook integrations\n• 🎯 Smart intent detection\n• 📧 Email escalation\n• 🌐 Website & app deployment\n\nWhat feature would you like to explore?",
    ]
  },
  {
    tag: 'technical_support',
    patterns: ['error', 'bug', 'not working', 'issue', 'problem', 'broken', 'crash', 'fix', 'trouble', 'help', 'support'],
    responses: [
      "🔧 I'm sorry to hear you're experiencing issues! Let me help you troubleshoot.\n\nCould you please describe:\n1. What exactly is happening?\n2. When did this start?\n3. What steps have you already tried?\n\nThis will help me provide the best solution!",
      "No worries, we'll get this sorted! 🛠️\n\nFor technical issues, please:\n1. Clear your browser cache\n2. Try a different browser\n3. Check your internet connection\n\nIf the problem persists, please share more details and I'll escalate to our tech team."
    ]
  },
  {
    tag: 'account',
    patterns: ['account', 'login', 'password', 'sign in', 'register', 'signup', 'profile', 'username', 'forgot', 'reset'],
    responses: [
      "🔐 For account-related issues:\n\n• **Forgot password?** → Click 'Reset Password' on the login page\n• **Account locked?** → Wait 30 mins or contact support@hexsoft.io\n• **New account?** → Visit our registration page\n• **Update profile?** → Go to Settings → Profile\n\nWhat specific account issue are you facing?",
    ]
  },
  {
    tag: 'refund',
    patterns: ['refund', 'money back', 'cancel', 'cancellation', 'return', 'chargeback'],
    responses: [
      "💳 Our refund policy:\n\n• We offer a **30-day money-back guarantee**\n• Refunds are processed within **5-7 business days**\n• To initiate a refund, please provide your order ID\n\nWould you like me to process a refund request for you?",
    ]
  },
  {
    tag: 'hours',
    patterns: ['hours', 'open', 'available', 'working hours', 'schedule', 'when', 'time', 'office'],
    responses: [
      "🕐 Our support availability:\n\n• **AI Chat (Me!)** – 24/7, always here for you! 🤖\n• **Live Agents** – Mon–Fri, 9AM–6PM (EST)\n• **Emergency Support** – Available for Enterprise clients\n• **Email** – support@hexsoft.io (response within 24 hrs)\n\nIs there anything I can help you with right now?",
    ]
  },
  {
    tag: 'contact',
    patterns: ['contact', 'reach', 'email', 'phone', 'call', 'speak to human', 'agent', 'representative', 'talk to someone'],
    responses: [
      "📬 Here's how to reach us:\n\n• **Email:** support@hexsoft.io\n• **Phone:** +1 (800) 429-7638\n• **Live Chat:** Available 9AM–6PM EST\n• **Twitter:** @HexSoftSupport\n\nWould you like me to connect you with a live agent?",
    ]
  },
  {
    tag: 'about',
    patterns: ['who are you', 'what are you', 'about', 'tell me about', 'company', 'hexsoft', 'nexus'],
    responses: [
      "🌟 I'm **Owais Smart AI**, the intelligent virtual assistant for HexSoft Solutions!\n\nHexSoft is a leading AI & software company specializing in:\n• 🤖 AI Chatbot Development\n• 📊 Data Analytics\n• 🌐 Web & Mobile Apps\n• ☁️ Cloud Solutions\n\nWe've helped 500+ businesses transform their customer experience with AI!",
    ]
  }
];

// ─── NLP Processor ──────────────────────────────────────────────────────────
function classifyIntent(message) {
  const lower = message.toLowerCase().trim();
  let bestMatch = null;
  let bestScore = 0;

  for (const intent of intents) {
    for (const pattern of intent.patterns) {
      if (lower.includes(pattern)) {
        const score = pattern.length / lower.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = intent;
        }
      }
    }
  }

  return bestMatch;
}

function getRandomResponse(responses) {
  return responses[Math.floor(Math.random() * responses.length)];
}

// ─── Sentiment Analyzer ──────────────────────────────────────────────────────
function analyzeSentiment(text) {
  const positive = ['great', 'excellent', 'love', 'amazing', 'happy', 'good', 'perfect', 'wonderful', 'fantastic'];
  const negative = ['angry', 'hate', 'terrible', 'awful', 'bad', 'worst', 'disappointed', 'frustrated', 'upset'];
  const lower = text.toLowerCase();
  
  let posScore = positive.filter(w => lower.includes(w)).length;
  let negScore = negative.filter(w => lower.includes(w)).length;
  
  if (negScore > posScore) return 'negative';
  if (posScore > negScore) return 'positive';
  return 'neutral';
}

// ─── Ollama Health Check ──────────────────────────────────────────────────────
async function checkOllama() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { timeout: 4000 });
    if (!res.ok) { ollamaAvailable = false; return; }
    const data = await res.json();
    const models = data.models || [];
    if (models.length === 0) {
      ollamaAvailable = false;
      console.log('⚠️  Ollama running but NO models found. Run: ollama pull llama3.2');
      return;
    }
    // Prefer the configured model, else use first available
    const match = models.find(m => m.name.startsWith(OLLAMA_MODEL));
    ollamaModel = match ? match.name : models[0].name;
    ollamaAvailable = true;
    console.log(`✅ Ollama connected! Model: ${ollamaModel}`);
    console.log(`   Available models: ${models.map(m => m.name).join(', ')}`);
  } catch (err) {
    ollamaAvailable = false;
    console.log('⚠️  Ollama not reachable — using NLP fallback only.');
  }
}

// ─── Ollama AI Integration ─────────────────────────────────────────────────
async function callOllamaAI(messages) {
  if (!ollamaAvailable) return { success: false, error: 'Ollama not available' };
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000); // 120s timeout (first load is slow)
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: ollamaModel,
        messages: [
          {
            role: 'system',
            content: `You are Owais Smart AI, a friendly, professional, and knowledgeable customer support assistant for HexSoft Solutions — a leading AI & software company.

Your capabilities:
- Answer questions about pricing ($9 Starter, $29 Pro, $99 Enterprise plans)
- Help with technical issues, account problems, refunds, and general inquiries  
- Provide information about HexSoft's services: AI chatbots, data analytics, web & mobile apps, cloud solutions
- Contact info: support@hexsoft.io | Phone: +1 (800) 429-7638
- Business hours: Mon–Fri 9AM–6PM EST (you're available 24/7 as AI)

Guidelines:
- Keep responses concise (2–5 sentences max)
- Use 1–2 relevant emojis per response
- Be empathetic, warm, and solution-focused
- If you cannot resolve an issue, recommend escalating to a live agent
- Never make up information — stick to what you know`
          },
          ...messages
        ],
        stream: false,
        options: { temperature: 0.7, num_predict: 256 }
      })
    });
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`Ollama HTTP ${response.status}`);
    const data = await response.json();
    const msg = data.message?.content || data.response || '';
    console.log(`🤖 Ollama [${ollamaModel}] responded (${msg.length} chars)`);
    return { success: true, message: msg };
  } catch (err) {
    if (err.name === 'AbortError') console.log('⏱️  Ollama timeout — falling back');
    else console.log(`⚠️  Ollama error: ${err.message}`);
    return { success: false, error: err.message };
  }
}

// ─── Fallback Smart Response ───────────────────────────────────────────────
function getFallbackResponse(message, sentiment) {
  const sentimentPrefix = {
    negative: "I understand your frustration, and I'm here to help! 💙\n\n",
    positive: "That's great to hear! 😊 ",
    neutral: ""
  };

  return sentimentPrefix[sentiment] + 
    "I'm not entirely sure I understood that. Could you rephrase your question? You can ask me about:\n\n" +
    "• 💰 Pricing & Plans\n" +
    "• 🔧 Technical Support\n" +
    "• 🔐 Account Issues\n" +
    "• 📬 Contact & Hours\n" +
    "• ✨ Features & Services";
}

// ─── API Routes ──────────────────────────────────────────────────────────────

// Create new session
app.post('/api/session', (req, res) => {
  const sessionId = uuidv4();
  sessions[sessionId] = {
    id: sessionId,
    messages: [],
    createdAt: new Date(),
    userInfo: req.body.userInfo || {}
  };
  res.json({ sessionId, botName: process.env.BOT_NAME || 'NexusAI' });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  const { message, sessionId } = req.body;
  
  if (!message || !sessionId) {
    return res.status(400).json({ error: 'Message and sessionId are required' });
  }

  // Get or create session
  if (!sessions[sessionId]) {
    sessions[sessionId] = { id: sessionId, messages: [], createdAt: new Date() };
  }

  const session = sessions[sessionId];
  const sentiment = analyzeSentiment(message);
  
  // Add user message to history
  session.messages.push({ role: 'user', content: message });

  let botResponse = '';
  let source = 'nlp';

  // Step 1: Try intent classification (NLP)
  const intent = classifyIntent(message);
  
  if (intent) {
    botResponse = getRandomResponse(intent.responses);
    source = 'nlp';
  } else {
    // Step 2: Try Ollama AI
    const aiResult = await callOllamaAI(session.messages);
    
    if (aiResult.success && aiResult.message) {
      botResponse = aiResult.message;
      source = 'ai';
    } else {
      // Step 3: Smart fallback
      botResponse = getFallbackResponse(message, sentiment);
      source = 'fallback';
    }
  }

  // Add bot response to history
  session.messages.push({ role: 'assistant', content: botResponse });

  // Keep conversation history manageable
  if (session.messages.length > 20) {
    session.messages = session.messages.slice(-20);
  }

  res.json({
    response: botResponse,
    sentiment,
    source,
    sessionId,
    timestamp: new Date().toISOString(),
    messageCount: session.messages.length
  });
});

// Get conversation history
app.get('/api/history/:sessionId', (req, res) => {
  const session = sessions[req.params.sessionId];
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json({ messages: session.messages, sessionId: req.params.sessionId });
});

// Analytics endpoint
app.get('/api/analytics', (req, res) => {
  const totalSessions = Object.keys(sessions).length;
  const totalMessages = Object.values(sessions).reduce((acc, s) => acc + s.messages.length, 0);
  const activeSessions = Object.values(sessions).filter(s => {
    const diff = (new Date() - new Date(s.createdAt)) / 1000 / 60;
    return diff < 30; // active in last 30 minutes
  }).length;

  res.json({
    totalSessions,
    totalMessages,
    activeSessions,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'online', bot: process.env.BOT_NAME || 'Owais Smart AI', timestamp: new Date().toISOString() });
});

// Ollama live status
app.get('/api/ollama-status', async (req, res) => {
  await checkOllama();
  res.json({
    available: ollamaAvailable,
    model: ollamaModel,
    url: OLLAMA_URL,
    timestamp: new Date().toISOString()
  });
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, async () => {
  console.log(`\n🤖 Owais Smart AI Chatbot Server running at http://localhost:${PORT}`);
  console.log(`📡 Checking Ollama at: ${OLLAMA_URL}`);
  console.log(`🧠 Preferred model  : ${OLLAMA_MODEL}`);
  await checkOllama();
  if (!ollamaAvailable) {
    console.log('💡 Tip: Pull a model with: ollama pull llama3.2');
    console.log('   Bot will use built-in NLP engine until Ollama is ready.\n');
  } else {
    console.log(`🚀 Full AI mode active — using ${ollamaModel}\n`);
  }
});

// Re-check Ollama every 60s (auto-reconnect once model finishes downloading)
setInterval(async () => {
  const wasAvailable = ollamaAvailable;
  await checkOllama();
  if (!wasAvailable && ollamaAvailable) {
    console.log(`\n🎉 Ollama just came online! Now using model: ${ollamaModel}\n`);
  }
}, 60000);
