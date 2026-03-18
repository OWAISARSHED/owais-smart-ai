# 🤖 Owais Smart AI — AI Chatbot with NLP

> An intelligent customer support chatbot powered by Natural Language Processing (NLP) and optional Ollama AI integration. Features a stunning glassmorphism dark UI with a full landing page and interactive chat interface.

---

## ✨ Features

- **Advanced NLP Engine** — Intent classification with pattern matching
- **Sentiment Analysis** — Detects positive, negative, and neutral tone
- **Ollama AI Integration** — Connects to local LLM (llama3.2) for smart responses
- **Smart Fallback** — Works without AI if Ollama isn't running
- **14+ Built-in Intents** — Pricing, support, account, refunds, hours, contact & more
- **Session Management** — Persistent conversation history per session
- **Stunning UI** — Dark glassmorphism design with animations
- **Export Chat** — Download conversations as text
- **Emoji Picker** — Quick emoji insertion
- **Quick Topic Chips** — Instant topic shortcuts
- **Analytics API** — `/api/analytics` endpoint
- **Responsive Design** — Works on desktop, tablet, and mobile

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Server

```bash
npm start
# or for development with auto-reload:
npm run dev
```

### 3. Open in Browser

```
http://localhost:3000
```

---

## 🧠 NLP + AI Architecture

```
User Message
     │
     ▼
Intent Classifier (NLP)
     │
     ├─ Match Found? → Pre-built Response
     │
     └─ No Match? → Ollama AI (local LLM)
                         │
                         └─ Offline? → Smart Fallback Response
```

### Built-in Intents:
| Intent | Triggers |
|--------|---------|
| greeting | hello, hi, hey, howdy |
| farewell | bye, goodbye, see you |
| pricing | price, cost, plans, subscription |
| features | features, capabilities, services |
| technical_support | error, bug, problem, help |
| account | login, password, account, forgot |
| refund | refund, cancel, money back |
| hours | hours, open, schedule, available |
| contact | contact, email, phone, agent |
| about | who are you, about, company |

---

## 🔌 Ollama Setup (Optional — Free Local AI)

1. Download Ollama: https://ollama.ai
2. Pull a model:
   ```bash
   ollama pull llama3.2
   ```
3. Ollama runs automatically on `http://localhost:11434`
4. The chatbot will use it for any message not matched by NLP

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|---------|-------------|
| POST | `/api/session` | Create new chat session |
| POST | `/api/chat` | Send message and get response |
| GET | `/api/history/:id` | Get conversation history |
| GET | `/api/analytics` | Usage statistics |
| GET | `/api/health` | Server health check |

### Example Chat Request:
```json
POST /api/chat
{
  "message": "What are your pricing plans?",
  "sessionId": "your-session-id"
}
```

### Example Response:
```json
{
  "response": "💰 Our pricing plans are...",
  "sentiment": "neutral",
  "source": "nlp",
  "sessionId": "your-session-id",
  "timestamp": "2026-03-11T00:00:00.000Z",
  "messageCount": 2
}
```

---

## 📁 Project Structure

```
Task 1/
├── server.js          # Express server + NLP engine
├── package.json       # Dependencies
├── .env               # Environment variables
├── public/
│   ├── index.html     # Landing page + Chat UI
│   ├── style.css      # Dark glassmorphism styles
│   └── app.js         # Frontend JavaScript
└── README.md
```

---

## 🎨 Tech Stack

- **Backend:** Node.js + Express.js
- **AI:** Ollama (local LLM) + Custom NLP engine
- **Frontend:** Vanilla HTML/CSS/JavaScript
- **Design:** Dark glassmorphism, CSS animations
- **Font:** Inter + Outfit (Google Fonts)

---

## 🌐 Deployment

To deploy on platforms (Heroku, Railway, Render):
1. Set environment variables in the platform dashboard
2. Change `OLLAMA_URL` to a hosted Ollama instance or use OpenAI API
3. Run `npm start`

---

Built with ❤️ for HexSoft Solutions Internship — Task 1
