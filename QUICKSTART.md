# CF AI Memory Chat - Quick Reference

## 🚀 Quick Commands

```bash
# Install dependencies
npm install

# Run locally
npm run dev

# Deploy to Cloudflare
npm run deploy

# Generate TypeScript types
npm run cf-typegen

# Login to Cloudflare
npx wrangler login

# View live logs
npx wrangler tail
```

## 📍 Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Chat UI |
| POST | `/api/chat` | Send message to AI |
| GET | `/api/history?sessionId=xxx` | Get conversation history |
| POST | `/api/clear` | Clear conversation |
| GET | `/api/health` | Health check |

## 🧪 API Examples

### Send Message
```bash
curl -X POST http://localhost:8787/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Tell me a joke","userId":"user123"}'
```

### Get History
```bash
curl "http://localhost:8787/api/history?sessionId=user123"
```

### Clear History
```bash
curl -X POST http://localhost:8787/api/clear \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"user123"}'
```

## 📁 File Structure

```
cf_ai_memory_chat/
├── src/
│   ├── index.ts       # Main Worker + API + UI
│   └── memory.ts      # Durable Object
├── wrangler.toml      # Config
├── package.json       # Dependencies
├── README.md          # Full documentation
├── PROMPTS.md         # AI assistance log
└── DEPLOYMENT.md      # Deploy guide
```

## ✅ Assignment Requirements

- ✅ **LLM**: Llama 3.3 via Workers AI
- ✅ **Workflow**: Cloudflare Workers
- ✅ **User Input**: Web chat interface
- ✅ **Memory**: Durable Objects
- ✅ **Repository**: Prefixed with `cf_ai_`
- ✅ **README.md**: Complete documentation
- ✅ **PROMPTS.md**: AI assistance documented

## 🎯 Key Features

1. **Persistent Conversations** - Durable Objects store history
2. **Context-Aware AI** - Uses last 10 messages for context
3. **Session Management** - Unique session IDs per user
4. **Modern UI** - Responsive chat interface
5. **RESTful API** - Clean API design

## 🔧 Configuration

Edit `wrangler.toml` to customize:
- Worker name
- Durable Object bindings
- Environment variables
- KV namespaces (optional)

## 📊 Testing Checklist

- [ ] Local development works (`npm run dev`)
- [ ] Can send messages
- [ ] Conversation history persists
- [ ] Clear history works
- [ ] Health endpoint responds
- [ ] Production deployment successful
- [ ] Public URL accessible

## 🐛 Common Issues

**"Durable Object not found"**
→ Run `npm run deploy` first

**TypeScript errors**
→ Run `npm run cf-typegen`

**Workers AI rate limit**
→ Wait or upgrade plan

## 📞 Resources

- [Cloudflare Dashboard](https://dash.cloudflare.com/)
- [Workers AI Models](https://developers.cloudflare.com/workers-ai/models/)
- [Durable Objects Guide](https://developers.cloudflare.com/durable-objects/)

---

**Repository**: `cf_ai_memory_chat`
**Tech Stack**: Workers AI (Llama 3.3) + Durable Objects + TypeScript
