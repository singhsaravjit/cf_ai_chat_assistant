# Screenshot Guide

This guide shows how to capture and present screenshots of your deployed application for the assignment submission.

## Required Screenshots

### 1. Chat Interface - Main View
**What to capture**: Full chat interface with a conversation

**How to prepare**:
1. Open your deployed application URL
2. Have a conversation with at least 5 message exchanges
3. Make sure the conversation shows:
   - Welcome message
   - User messages (right-aligned, purple)
   - AI responses (left-aligned, white)
   - Message count in header
   - Session ID visible

**Recommended messages to demonstrate features**:
```
User: "Hello! What can you help me with?"
AI: [Response about capabilities]
User: "Remember that I'm a software developer interested in AI"
AI: [Acknowledges and responds]
User: "What did I just tell you about myself?"
AI: [Should recall you're a developer] - Demonstrates memory!
```

### 2. Developer Console - Network Tab
**What to capture**: Network activity showing API calls

**How to prepare**:
1. Open browser DevTools (F12)
2. Go to Network tab
3. Send a message
4. Filter by: XHR or Fetch
5. Capture showing:
   - POST to `/api/chat` with 200 status
   - Response time
   - Response payload

### 3. Cloudflare Dashboard - Workers
**What to capture**: Deployed Worker in Cloudflare dashboard

**How to navigate**:
1. Go to https://dash.cloudflare.com/
2. Click "Workers & Pages"
3. Click on "cf-ai-memory-chat"
4. Capture showing:
   - Worker name
   - Deployed URL
   - Recent metrics/requests

### 4. Cloudflare Dashboard - Durable Objects
**What to capture**: Durable Objects in use

**How to navigate**:
1. In Cloudflare dashboard
2. Workers & Pages → cf-ai-memory-chat
3. Scroll to "Durable Objects"
4. Capture showing active instances

### 5. API Response - Postman/curl
**What to capture**: Raw API response

**Using curl** (copy this exact command):
```bash
curl -X POST https://your-worker.workers.dev/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"What is Cloudflare Workers AI?","userId":"demo"}' | jq
```

**Using Postman**:
1. Create POST request to `/api/chat`
2. Body: JSON with message field
3. Send and capture response showing:
   - `response` field with AI-generated text
   - `conversationId`
   - `messageCount`
   - `model: "llama-3.3-70b-instruct"`

### 6. Code Snippets
**What to capture**: Key code sections

**Recommended snippets**:
1. **Workers AI integration** (`src/index.ts` - handleChat function)
2. **Durable Object** (`src/memory.ts` - ConversationMemory class)
3. **Chat UI** (The embedded HTML in getChatHTML)

## Screenshot Format

### Best Practices
- **Resolution**: 1920x1080 or higher
- **Format**: PNG (better quality than JPG)
- **Annotations**: Add arrows/text to highlight key features
- **Cropping**: Remove sensitive information (API keys, account IDs)
- **Theme**: Light mode recommended for clarity

### Annotation Suggestions
Use tools like:
- Windows: Snipping Tool + Paint 3D
- Mac: Screenshot + Preview
- Web: Annotely.com, Markup.io
- Cross-platform: ShareX, Greenshot

### What to Annotate
1. **Chat messages**: Label "User input" and "AI response"
2. **Memory demonstration**: Circle the part where AI recalls context
3. **API response**: Highlight the AI model name
4. **Dashboard**: Circle request count and active status

## Creating a Demo GIF

**Tools**:
- Windows: ScreenToGif
- Mac: Kap, Gifski
- Web: Recordit.co

**What to record** (30-60 seconds):
1. Load the page
2. Type and send a message
3. Show AI typing indicator
4. Display AI response
5. Send a follow-up message referencing previous context
6. AI demonstrates memory by recalling context

**Settings**:
- FPS: 15-20 (smooth but small file size)
- Resolution: 1280x720 (good balance)
- Max size: 10MB for GitHub

## Creating an Architecture Diagram Screenshot

### Option 1: From ARCHITECTURE.md
The ARCHITECTURE.md file contains ASCII diagrams. You can:
1. Open ARCHITECTURE.md in VS Code
2. Use a Markdown preview
3. Screenshot the diagrams

### Option 2: Create Visual Diagram
Use tools like:
- draw.io (diagrams.net)
- Lucidchart
- Excalidraw
- Cloudflare's own templates

**Include in diagram**:
- Browser/Client
- Cloudflare Workers
- Workers AI (Llama 3.3)
- Durable Objects
- Request flow arrows

## Organizing Screenshots

### Folder Structure
```
screenshots/
├── 01-chat-interface.png
├── 02-conversation-with-memory.png
├── 03-api-response.png
├── 04-cloudflare-dashboard.png
├── 05-durable-objects.png
├── 06-code-workers-ai.png
├── 07-code-durable-object.png
├── 08-architecture-diagram.png
└── demo.gif
```

### In README
Add a "Screenshots" section:

```markdown
## 📸 Screenshots

### Chat Interface
![Chat Interface](screenshots/01-chat-interface.png)

### Memory Demonstration
![AI Memory](screenshots/02-conversation-with-memory.png)

### Demo
![Demo GIF](screenshots/demo.gif)
```

## What to Highlight

### For Evaluators
Make it easy to see these key points:

1. **✅ LLM Usage**: Show "llama-3.3-70b-instruct" in API response
2. **✅ Memory/State**: Demonstrate AI recalling previous messages
3. **✅ User Input**: Clear chat interface
4. **✅ Workflow**: Cloudflare Workers dashboard showing deployment
5. **✅ Repository**: Show `cf_ai_` prefix in repo name

### Pro Tips
- Add captions to each screenshot
- Use consistent styling/annotations
- Number screenshots in logical order
- Include both UI and technical views
- Show real data, not lorem ipsum

## Example Captions

```markdown
### Screenshot 1: Chat Interface
The main chat interface showing a conversation with the AI assistant. 
Notice the session ID in the header and message count.

### Screenshot 2: Memory in Action
The AI demonstrates memory by recalling that the user is a software 
developer, as mentioned in the previous message.

### Screenshot 3: API Response
Raw API response showing the Llama 3.3 model in use and conversation metadata.

### Screenshot 4: Cloudflare Workers Dashboard
The deployed Worker showing active status and recent request metrics.

### Screenshot 5: Durable Objects
Active Durable Object instances managing conversation state.
```

## Quality Checklist

Before submitting screenshots:
- [ ] All text is readable (not blurry)
- [ ] Key features are highlighted/annotated
- [ ] No sensitive information visible
- [ ] Filenames are descriptive
- [ ] Consistent image format (PNG)
- [ ] Appropriate file sizes (<5MB each)
- [ ] Properly referenced in README
- [ ] Demonstrates all 4 requirements

## Alternative: Video Demo

Instead of GIF, consider a short video:

**Platform**: YouTube, Loom, or GitHub Video

**Script** (2-3 minutes):
1. "Hi, this is my Cloudflare AI chat application"
2. Show the deployed URL
3. "It uses Llama 3.3 via Workers AI"
4. Send messages demonstrating the chat
5. "Notice how it remembers context" - show memory
6. Quick code walkthrough
7. Show Cloudflare dashboard
8. "All running on Cloudflare's edge network"

**Benefits**:
- More engaging than screenshots
- Can narrate key features
- Shows real-time performance
- Easier to demonstrate memory

---

With good screenshots and a demo, evaluators can quickly see your application meets all requirements!
