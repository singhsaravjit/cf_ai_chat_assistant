# Architecture Documentation

## System Overview

CF AI Memory Chat is a serverless, edge-deployed conversational AI application built entirely on Cloudflare's infrastructure. It demonstrates a modern, scalable architecture for AI-powered applications.

## High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                         Client Layer                          │
│  ┌────────────────────────────────────────────────────────┐  │
│  │         Web Browser (HTML/CSS/JavaScript)              │  │
│  │  • Chat UI with real-time updates                      │  │
│  │  • LocalStorage for session management                 │  │
│  │  • Fetch API for HTTP requests                         │  │
│  └─────────────────────┬──────────────────────────────────┘  │
└────────────────────────┼─────────────────────────────────────┘
                         │ HTTPS
                         ▼
┌──────────────────────────────────────────────────────────────┐
│                    Cloudflare Edge Network                    │
│  ┌────────────────────────────────────────────────────────┐  │
│  │              Cloudflare Workers (Router)               │  │
│  │  • Request routing and handling                        │  │
│  │  • CORS management                                     │  │
│  │  • API endpoint orchestration                          │  │
│  │  • Static HTML serving                                 │  │
│  └─────┬──────────────────┬──────────────────┬────────────┘  │
│        │                  │                  │                │
│        ▼                  ▼                  ▼                │
│  ┌──────────┐      ┌──────────┐      ┌──────────────┐       │
│  │ Workers  │      │ Durable  │      │ KV Storage   │       │
│  │   AI     │      │ Objects  │      │  (Optional)  │       │
│  │ (Llama   │      │ (Memory) │      │              │       │
│  │  3.3)    │      │          │      │              │       │
│  └──────────┘      └──────────┘      └──────────────┘       │
└──────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Client Layer (Browser)

**Technology**: Pure HTML5, CSS3, JavaScript (ES6+)

**Responsibilities**:
- Render chat interface
- Manage user input
- Display conversation history
- Handle session state (localStorage)
- Make API requests to Worker

**Key Features**:
- Responsive design (mobile-friendly)
- Real-time UI updates
- Typing indicators
- Session persistence across page reloads

**Code Location**: Embedded in `src/index.ts` → `getChatHTML()`

---

### 2. Cloudflare Workers (API Layer)

**Technology**: TypeScript, Workers Runtime

**Responsibilities**:
- Route incoming HTTP requests
- Serve static HTML/CSS/JS
- Handle API endpoints
- Coordinate between AI and Durable Objects
- Implement CORS
- Error handling and logging

**API Endpoints**:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/` | GET | Serve chat UI |
| `/api/chat` | POST | Process chat messages |
| `/api/history` | GET | Retrieve conversation history |
| `/api/clear` | POST | Clear conversation |
| `/api/health` | GET | Health check |

**Request Flow**:
```
HTTP Request → CORS Check → Route Handler → Business Logic → Response
```

**Code Location**: `src/index.ts`

---

### 3. Workers AI (LLM Layer)

**Technology**: Cloudflare Workers AI, Llama 3.3 70B Instruct

**Model Details**:
- **Model**: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
- **Parameters**: 70 billion
- **Quantization**: FP8 (fast inference)
- **Context Window**: Up to 8,192 tokens

**Responsibilities**:
- Process natural language input
- Generate contextual responses
- Maintain conversation coherence

**Integration Pattern**:
```typescript
const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
  messages: [
    { role: 'system', content: systemPrompt },
    ...conversationHistory,
    { role: 'user', content: userMessage }
  ],
  stream: false
});
```

**Key Features**:
- Edge inference (low latency)
- No external API dependencies
- Context-aware responses
- Automatic prompt formatting

---

### 4. Durable Objects (State Layer)

**Technology**: Cloudflare Durable Objects

**Class**: `ConversationMemory`

**Responsibilities**:
- Store conversation messages persistently
- Manage conversation state per session
- Provide CRUD operations for messages
- Handle conversation lifecycle

**Data Model**:
```typescript
interface ConversationState {
  messages: ConversationMessage[];
  userId: string;
  createdAt: number;
  lastActivity: number;
}

interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}
```

**Storage Strategy**:
- **Instance Per Session**: Each user session gets unique DO instance
- **Message Limit**: Maximum 50 messages per conversation
- **Persistence**: Automatic state persistence to durable storage
- **Lifecycle**: Hibernation when inactive, instant wake-up

**Key Operations**:
- `POST /message` - Add message to history
- `GET /history` - Retrieve all messages
- `DELETE /clear` - Clear conversation
- `GET /summary` - Get conversation stats

**Code Location**: `src/memory.ts`

---

### 5. KV Storage (Optional)

**Technology**: Cloudflare Workers KV

**Purpose**: 
- Store global configuration
- Cache frequently accessed data
- User preferences (future enhancement)

**Note**: Currently optional, not required for basic functionality.

---

## Data Flow

### Chat Message Flow

```
┌─────────┐
│  User   │
│ Types   │
│ Message │
└────┬────┘
     │
     ▼
┌────────────────┐
│ Frontend       │
│ • Validate     │
│ • Send POST    │
└────┬───────────┘
     │
     ▼
┌────────────────┐
│ Worker         │
│ • Route /chat  │
│ • Get sessionId│
└────┬───────────┘
     │
     ├──────────────────────┐
     │                      │
     ▼                      ▼
┌────────────┐      ┌──────────────┐
│ Durable    │      │ Workers AI   │
│ Objects    │      │              │
│ • Fetch    │      │ • Prepare    │
│   history  │      │   context    │
└────┬───────┘      │ • Call LLM   │
     │              │ • Generate   │
     │              │   response   │
     │              └──────┬───────┘
     │                     │
     │◄────────────────────┘
     │
     │ (Save user msg)
     │ (Save AI response)
     │
     ▼
┌────────────────┐
│ Response       │
│ • AI reply     │
│ • Metadata     │
└────┬───────────┘
     │
     ▼
┌────────────────┐
│ Frontend       │
│ • Display msg  │
│ • Update UI    │
└────────────────┘
```

### Sequence Diagram

```
User         Frontend       Worker       DurableObj    WorkersAI
 │              │             │              │            │
 │─ type msg ──>│             │              │            │
 │              │─ POST /chat >│             │            │
 │              │             │─ GET history >│           │
 │              │             │<────────────┘│           │
 │              │             │                           │
 │              │             │─ prepare context ────────>│
 │              │             │                           │
 │              │             │<──── AI response ─────────┘
 │              │             │                           │
 │              │             │─ save user msg ──────────>│
 │              │             │─ save AI msg ────────────>│
 │              │             │                           │
 │              │<─ response ─│                           │
 │<─ display ───│             │                           │
```

---

## Scalability

### Horizontal Scaling
- **Workers**: Auto-scale to handle millions of requests
- **Durable Objects**: One instance per conversation (isolated)
- **Workers AI**: Shared inference capacity

### Performance Characteristics
- **Cold Start**: <10ms (Workers)
- **AI Inference**: 200-500ms (varies by prompt size)
- **Total Latency**: Typically <1s
- **Throughput**: Limited by Workers AI quota

### Geographic Distribution
- **Edge Deployment**: 275+ data centers globally
- **Smart Routing**: Requests routed to nearest edge
- **DO Hinting**: DO instance stays near user

---

## Security Architecture

### Network Security
- **HTTPS Only**: All traffic encrypted (TLS 1.3)
- **CORS**: Configurable cross-origin policies
- **DDoS Protection**: Built-in Cloudflare protection

### Application Security
- **Input Validation**: All user inputs validated
- **XSS Prevention**: HTML escaping in UI
- **Rate Limiting**: Can be added via Cloudflare dashboard
- **Isolation**: Each session isolated in separate DO

### Authentication (Future)
- Cloudflare Access integration
- JWT token validation
- OAuth 2.0 support

---

## Monitoring & Observability

### Metrics Available
- Request count
- Error rate
- Latency percentiles
- Workers AI usage
- Durable Objects active instances

### Logging
- Structured logs via `console.log()`
- Real-time tailing: `wrangler tail`
- Log aggregation via Logpush (paid plans)

### Alerting
- Cloudflare dashboard alerts
- Custom webhooks for critical errors
- Email notifications

---

## Cost Model

### Free Tier Limits
- **Workers**: 100,000 requests/day
- **Workers AI**: 10,000 neurons/day
- **Durable Objects**: Not included in free tier

### Paid Tier ($5/month minimum)
- **Workers**: 10M requests/month
- **Workers AI**: 1M neurons/month
- **Durable Objects**: Unlimited instances
  - $0.15 per million requests
  - $0.20/GB-month storage

### Typical Usage Costs
- **100 daily users**: ~$5/month
- **1,000 daily users**: ~$10-15/month
- **10,000 daily users**: ~$50-100/month

---

## Technology Stack Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | HTML/CSS/JS | User interface |
| API | Cloudflare Workers | Request handling |
| LLM | Workers AI (Llama 3.3) | AI inference |
| State | Durable Objects | Persistent memory |
| Storage | KV (optional) | Key-value data |
| Infrastructure | Cloudflare Edge | Global deployment |
| Language | TypeScript | Type-safe code |
| Build Tool | Wrangler | Deploy & dev |

---

## Design Decisions

### Why Cloudflare Workers?
- ✅ Edge deployment (low latency)
- ✅ Serverless (no infrastructure management)
- ✅ Integrated AI platform
- ✅ Cost-effective at scale

### Why Durable Objects?
- ✅ Strong consistency guarantees
- ✅ Geographic affinity
- ✅ Automatic persistence
- ✅ Isolated state per session

### Why Llama 3.3?
- ✅ High quality responses
- ✅ Fast inference (FP8 quantization)
- ✅ Good instruction following
- ✅ No external API needed

### Why Embedded UI?
- ✅ Simplicity (single deployment)
- ✅ No separate static hosting needed
- ✅ Faster load times (edge delivery)
- ✅ Easier maintenance

---

## Future Enhancements

### Planned Features
1. **Authentication** - User login/registration
2. **Voice Input** - Speech-to-text integration
3. **Multi-Modal** - Image understanding
4. **Export** - Download conversation history
5. **Themes** - Customizable UI themes
6. **Streaming** - Real-time response streaming
7. **Analytics** - User behavior insights

### Potential Integrations
- Cloudflare Stream (video)
- Cloudflare Images (image processing)
- Cloudflare R2 (file storage)
- Webhooks (external integrations)

---

## Limitations

### Current Limitations
1. **No authentication** - Anyone can access
2. **Session-based only** - No cross-device sync
3. **50 message limit** - Older messages are pruned
4. **No streaming** - Responses come all at once
5. **Text-only** - No image/audio input

### Platform Limitations
1. **Workers CPU time**: 50ms per request (can burst)
2. **Workers AI rate limits**: Based on plan tier
3. **Durable Objects**: Require paid Workers plan
4. **Request size**: 100MB max

---

## Maintenance

### Regular Tasks
- Monitor error rates
- Check AI response quality
- Review storage usage
- Update dependencies
- Test after Cloudflare platform updates

### Backup Strategy
- Durable Objects auto-persist
- No manual backups needed
- Export functionality recommended for users

---

This architecture demonstrates modern serverless, edge-first application design optimized for AI workloads.
