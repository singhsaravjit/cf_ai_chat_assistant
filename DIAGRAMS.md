# Visual Diagrams

This file contains ASCII diagrams for visualizing the application architecture and data flow.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER'S BROWSER                               │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    Chat Interface (HTML/CSS/JS)                │  │
│  │  • Purple gradient UI                                          │  │
│  │  • Message input & display                                     │  │
│  │  • Session management (localStorage)                           │  │
│  │  • Real-time updates & typing indicators                       │  │
│  └───────────────────────────┬───────────────────────────────────┘  │
└────────────────────────────────┼────────────────────────────────────┘
                                 │
                                 │ HTTPS (TLS 1.3)
                                 │
┌────────────────────────────────┼────────────────────────────────────┐
│         CLOUDFLARE EDGE NETWORK (275+ Data Centers)                 │
│                                │                                     │
│  ┌─────────────────────────────▼──────────────────────────────────┐ │
│  │               CLOUDFLARE WORKER (Router & API)                  │ │
│  │  • TypeScript Runtime                                           │ │
│  │  • Request routing (/api/chat, /api/history, etc.)             │ │
│  │  • CORS handling                                                │ │
│  │  • Error handling & logging                                     │ │
│  │  • Static HTML serving                                          │ │
│  └──────┬────────────────┬────────────────┬─────────────────────┘  │
│         │                │                │                         │
│         ▼                ▼                ▼                         │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐               │
│  │  WORKERS AI │  │  DURABLE    │  │  KV STORAGE  │               │
│  │             │  │  OBJECTS    │  │  (Optional)  │               │
│  │  Llama 3.3  │  │             │  │              │               │
│  │  70B Model  │  │  Per-User   │  │  Config &    │               │
│  │             │  │  Memory     │  │  Cache       │               │
│  │  • Inference│  │  • Messages │  │              │               │
│  │  • Context  │  │  • State    │  │              │               │
│  │  • Response │  │  • History  │  │              │               │
│  └─────────────┘  └─────────────┘  └──────────────┘               │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Request Flow - Chat Message

```
┌──────────┐
│  User    │ "Tell me about AI"
│  Browser │
└────┬─────┘
     │
     │ 1. POST /api/chat
     │    { message: "Tell me about AI", sessionId: "abc123" }
     │
     ▼
┌─────────────────────────────────────────────────────────┐
│  Cloudflare Worker                                      │
│  ┌───────────────────────────────────────────────────┐ │
│  │  handleChat()                                      │ │
│  │  1. Parse request                                  │ │
│  │  2. Extract sessionId                              │ │
│  │  3. Validate input                                 │ │
│  └───────────────────────────────────────────────────┘ │
└──────────┬──────────────────────────────────────────────┘
           │
           │ 3. Get conversation history
           ├──────────────────────────────┐
           │                              │
           ▼                              ▼
┌───────────────────────┐      ┌──────────────────────┐
│  Durable Object       │      │  Workers AI          │
│  (ConversationMemory) │      │                      │
│                       │      │  (Standby)           │
│  GET /history         │      │                      │
│                       │      │                      │
│  Returns:             │      │                      │
│  [                    │      │                      │
│    {role: "user",     │      │                      │
│     content: "Hi"},   │      │                      │
│    {role: "assistant",│      │                      │
│     content: "Hello!"}│      │                      │
│  ]                    │      │                      │
└───────────┬───────────┘      └──────────────────────┘
            │                              ▲
            │ 4. History retrieved         │
            │                              │
            └──────────────────────────────┤
                                           │
┌──────────────────────────────────────────┴────────────┐
│  Worker - Prepare Context                             │
│  ┌─────────────────────────────────────────────────┐  │
│  │  messages = [                                    │  │
│  │    {role: "system", content: "You are helpful"},│  │
│  │    ...last_10_messages,                          │  │
│  │    {role: "user", content: "Tell me about AI"}  │  │
│  │  ]                                               │  │
│  └─────────────────────────────────────────────────┘  │
└──────────────────┬────────────────────────────────────┘
                   │
                   │ 5. Call AI with context
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  Workers AI - Llama 3.3 70B                          │
│  ┌────────────────────────────────────────────────┐  │
│  │  • Receives messages array                     │  │
│  │  • Processes with 70B parameters               │  │
│  │  • Generates context-aware response            │  │
│  │  • Returns:                                     │  │
│  │    "AI stands for Artificial Intelligence..."  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────┬───────────────────────────────────┘
                   │
                   │ 6. AI Response
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  Worker - Save Conversation                          │
│  ┌────────────────────────────────────────────────┐  │
│  │  1. Save user message to Durable Object       │  │
│  │  2. Save AI response to Durable Object        │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────┬───────────────────────────────────┘
                   │
                   │ 7. POST /message (x2)
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  Durable Object - Store Messages                     │
│  ┌────────────────────────────────────────────────┐  │
│  │  messages.push({                               │  │
│  │    role: "user",                               │  │
│  │    content: "Tell me about AI",                │  │
│  │    timestamp: 1700000000                       │  │
│  │  })                                            │  │
│  │  messages.push({                               │  │
│  │    role: "assistant",                          │  │
│  │    content: "AI stands for...",                │  │
│  │    timestamp: 1700000002                       │  │
│  │  })                                            │  │
│  │                                                 │  │
│  │  ✅ Persisted to durable storage               │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────┬───────────────────────────────────┘
                   │
                   │ 8. Success confirmation
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  Worker - Format Response                            │
│  ┌────────────────────────────────────────────────┐  │
│  │  return {                                       │  │
│  │    response: "AI stands for...",               │  │
│  │    conversationId: "abc123",                   │  │
│  │    messageCount: 4,                            │  │
│  │    model: "llama-3.3-70b-instruct"             │  │
│  │  }                                              │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────┬───────────────────────────────────┘
                   │
                   │ 9. JSON Response
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  User Browser                                         │
│  ┌────────────────────────────────────────────────┐  │
│  │  • Receive response                            │  │
│  │  • Update message count                        │  │
│  │  • Display AI message in chat                  │  │
│  │  • Scroll to bottom                            │  │
│  │  • Enable input field                          │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘

Total Time: < 1 second (typically 200-800ms)
```

---

## Data Model - Durable Object

```
┌─────────────────────────────────────────────────────┐
│  ConversationMemory (Durable Object)                │
│  ID: derived from sessionId/userId                  │
├─────────────────────────────────────────────────────┤
│  STATE:                                             │
│  ┌───────────────────────────────────────────────┐ │
│  │  conversation: {                               │ │
│  │    messages: [                                 │ │
│  │      {                                         │ │
│  │        role: "user" | "assistant" | "system", │ │
│  │        content: string,                        │ │
│  │        timestamp: number                       │ │
│  │      },                                        │ │
│  │      ...                                       │ │
│  │    ],                                          │ │
│  │    userId: string,                             │ │
│  │    createdAt: number,                          │ │
│  │    lastActivity: number                        │ │
│  │  }                                             │ │
│  └───────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────┤
│  METHODS:                                           │
│  • POST /message    → Add message to history       │
│  • GET /history     → Retrieve all messages        │
│  • DELETE /clear    → Clear conversation           │
│  • GET /summary     → Get conversation stats       │
├─────────────────────────────────────────────────────┤
│  STORAGE:                                           │
│  • Automatic persistence to durable storage        │
│  • Strong consistency guarantees                   │
│  • Geographic affinity (stays near user)           │
│  • Max 50 messages (auto-pruned)                   │
└─────────────────────────────────────────────────────┘
```

---

## Memory & Context Flow

```
Chat Session Timeline:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Message 1:
User: "My name is Alice"
         │
         ├──→ Stored in Durable Object
         │
         └──→ AI: "Nice to meet you, Alice!"
                    │
                    └──→ Stored in Durable Object

Message 2:
User: "What's my name?"
         │
         ├──→ Durable Object provides context:
         │     [
         │       {user: "My name is Alice"},
         │       {assistant: "Nice to meet you, Alice!"}
         │     ]
         │
         └──→ AI with context: "Your name is Alice!"
                    │
                    └──→ Stored in Durable Object

Message 3:
User: "Tell me a joke"
         │
         ├──→ Durable Object provides context:
         │     [
         │       {user: "My name is Alice"},
         │       {assistant: "Nice to meet you..."},
         │       {user: "What's my name?"},
         │       {assistant: "Your name is Alice!"}
         │     ]
         │
         └──→ AI with context: "Sure, Alice! Why did..."
                    │
                    └──→ Stored in Durable Object

✨ Memory persists across page reloads!
✨ Context window: Last 10 messages
✨ Storage limit: 50 messages max
```

---

## Component Interaction Matrix

```
┌────────────────┬──────────┬────────────┬──────────┬─────────┐
│                │ Browser  │   Worker   │ Durable  │Workers  │
│                │          │            │ Objects  │   AI    │
├────────────────┼──────────┼────────────┼──────────┼─────────┤
│ Browser        │    -     │  HTTP API  │    -     │    -    │
│                │          │  (REST)    │          │         │
├────────────────┼──────────┼────────────┼──────────┼─────────┤
│ Worker         │  HTML/   │     -      │  Fetch   │ AI.run()│
│                │  JSON    │            │   API    │         │
├────────────────┼──────────┼────────────┼──────────┼─────────┤
│ Durable        │    -     │   JSON     │    -     │    -    │
│ Objects        │          │ Response   │          │         │
├────────────────┼──────────┼────────────┼──────────┼─────────┤
│ Workers AI     │    -     │   JSON     │    -     │    -    │
│                │          │ Response   │          │         │
└────────────────┴──────────┴────────────┴──────────┴─────────┘

Communication Protocols:
• Browser ↔ Worker: HTTPS (REST API)
• Worker ↔ Durable Objects: Internal Fetch API
• Worker ↔ Workers AI: Internal AI binding
• All JSON data format
```

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│  GITHUB REPOSITORY                                      │
│  github.com/YOUR_USERNAME/cf_ai_memory_chat             │
│                                                         │
│  • Source code (src/)                                   │
│  • Configuration (wrangler.toml)                        │
│  • Documentation (*.md)                                 │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ git push
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│  GITHUB ACTIONS (CI/CD)                                 │
│                                                         │
│  • Checkout code                                        │
│  • Install dependencies                                 │
│  • Run wrangler deploy                                  │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ Deploy via Wrangler
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│  CLOUDFLARE NETWORK                                     │
│  ┌───────────────────────────────────────────────────┐ │
│  │  Worker deployed to 275+ locations               │ │
│  │  • Instant global distribution                    │ │
│  │  • Automatic scaling                              │ │
│  │  • Zero-downtime updates                          │ │
│  └───────────────────────────────────────────────────┘ │
│                                                         │
│  URL: cf-ai-memory-chat.your-subdomain.workers.dev     │
└─────────────────────────────────────────────────────────┘
                 │
                 │ Accessed by users worldwide
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│  USERS WORLDWIDE                                        │
│  • Routed to nearest edge location                     │
│  • Sub-50ms latency                                    │
│  • 99.99% uptime                                       │
└─────────────────────────────────────────────────────────┘
```

---

## Error Flow

```
Request with Error
       │
       ▼
┌──────────────────┐
│  Worker          │
│  Try-Catch       │
└────────┬─────────┘
         │
         ├─ API Error ────────────────┐
         │                            │
         ├─ AI Error ─────────────────┤
         │                            │
         ├─ Durable Object Error ─────┤
         │                            │
         └─ Unknown Error ────────────┤
                                      │
                                      ▼
                        ┌──────────────────────────┐
                        │  Error Handler           │
                        │  • Log error             │
                        │  • Format response       │
                        │  • Return 500/400        │
                        └──────────┬───────────────┘
                                   │
                                   ▼
                        ┌──────────────────────────┐
                        │  User sees:              │
                        │  "Sorry, error occurred" │
                        │  + Retry button          │
                        └──────────────────────────┘
```

---

These diagrams help visualize:
- System architecture
- Request/response flow
- Data persistence
- Component interactions
- Deployment process
- Error handling

Use these in presentations or documentation to explain the system!
