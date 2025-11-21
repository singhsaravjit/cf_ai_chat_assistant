# Getting Started - Complete Submission Guide

This guide will walk you through setting up, testing, and submitting your Cloudflare AI application for the assignment.

## 🎯 Goal

Submit a working AI-powered application that demonstrates:
1. ✅ LLM integration (Llama 3.3)
2. ✅ Workflow/coordination (Workers + Durable Objects)
3. ✅ User input (Chat interface)
4. ✅ Memory/state (Persistent conversations)

## ⏱️ Time Estimate

- **Setup**: 10 minutes
- **Testing**: 15 minutes
- **Deployment**: 10 minutes
- **GitHub**: 5 minutes
- **Total**: ~40 minutes

---

## Step 1: Initial Setup (10 minutes)

### 1.1 Verify Files

Check that you have all these files in `d:\cloudflareassignment\cf_ai_memory_chat\`:

```
cf_ai_memory_chat/
├── src/
│   ├── index.ts          ✅
│   └── memory.ts         ✅
├── .github/workflows/
│   └── deploy.yml        ✅
├── package.json          ✅
├── wrangler.toml         ✅
├── tsconfig.json         ✅
├── README.md             ✅
├── PROMPTS.md            ✅
├── ARCHITECTURE.md       ✅
├── DEPLOYMENT.md         ✅
├── QUICKSTART.md         ✅
├── CHECKLIST.md          ✅
├── SCREENSHOTS.md        ✅
├── CONTRIBUTING.md       ✅
├── LICENSE               ✅
├── .gitignore            ✅
├── .env.example          ✅
└── GETTING_STARTED.md    ✅ (this file)
```

### 1.2 Install Dependencies

Open PowerShell in the project directory:

```powershell
cd d:\cloudflareassignment\cf_ai_memory_chat
npm install
```

Expected output:
```
added XX packages in Xs
```

### 1.3 Install Wrangler (if not already installed)

```powershell
npm install -g wrangler
```

---

## Step 2: Cloudflare Account Setup (5 minutes)

### 2.1 Create Account (if needed)

1. Go to: https://dash.cloudflare.com/sign-up
2. Sign up with email
3. Verify your email
4. Complete onboarding

### 2.2 Login via Wrangler

```powershell
npx wrangler login
```

This will:
1. Open your browser
2. Ask you to authorize Wrangler
3. Click "Allow"
4. Return to terminal

Expected output:
```
Successfully logged in.
```

### 2.3 Verify Login

```powershell
npx wrangler whoami
```

Should show your account email.

---

## Step 3: Local Testing (15 minutes)

### 3.1 Start Development Server

```powershell
npm run dev
```

Expected output:
```
⛅️ wrangler 3.x.x
------------------
wrangler dev now uses local mode by default
Your worker is now running at http://localhost:8787/
```

### 3.2 Test the Chat Interface

1. Open browser: http://localhost:8787
2. You should see the purple gradient chat interface
3. Type a message: "Hello! What can you do?"
4. Press Enter or click Send
5. Wait for AI response (may take a few seconds)

**If it works**: ✅ Proceed to next step
**If it fails**: See troubleshooting below

### 3.3 Test Memory Feature

Send these messages in sequence:

```
1. "My name is Alex and I'm a software developer"
   [Wait for response]

2. "What is my name?"
   [AI should respond with "Alex"]

3. "What is my profession?"
   [AI should respond with "software developer"]
```

**If AI remembers**: ✅ Memory is working!

### 3.4 Test API Endpoints

In a new PowerShell window:

```powershell
# Health check
curl http://localhost:8787/api/health

# Chat endpoint
curl -X POST http://localhost:8787/api/chat `
  -H "Content-Type: application/json" `
  -d '{"message":"Test message","userId":"test-user"}'

# Get history
curl "http://localhost:8787/api/history?sessionId=test-user"
```

All should return JSON responses.

### 3.5 Stop Development Server

In the terminal running `npm run dev`, press `Ctrl+C`

---

## Step 4: Deployment to Cloudflare (10 minutes)

### 4.1 Update Configuration (Optional)

Edit `wrangler.toml` if you want to customize:

```toml
name = "cf-ai-memory-chat"  # Change this to your preferred name
```

**Note**: Keep it short and URL-friendly

### 4.2 Deploy

```powershell
npm run deploy
```

Expected output:
```
Total Upload: ~XX KiB
Uploaded cf-ai-memory-chat (X.XX sec)
Published cf-ai-memory-chat (X.XX sec)
  https://cf-ai-memory-chat.your-subdomain.workers.dev
Current Deployment ID: xxxxx-xxxx-xxxx
```

**Copy the URL** - you'll need it!

### 4.3 Test Deployed Application

Open the URL in your browser:
```
https://cf-ai-memory-chat.your-subdomain.workers.dev
```

Repeat the memory test from Step 3.3.

### 4.4 Test Production API

```powershell
# Replace with your actual URL
$WORKER_URL = "https://cf-ai-memory-chat.your-subdomain.workers.dev"

# Health check
curl "$WORKER_URL/api/health"

# Chat
curl -X POST "$WORKER_URL/api/chat" `
  -H "Content-Type: application/json" `
  -d '{"message":"Hello production!","userId":"prod-test"}'
```

---

## Step 5: GitHub Repository (10 minutes)

### 5.1 Initialize Git

```powershell
cd d:\cloudflareassignment\cf_ai_memory_chat
git init
git add .
git commit -m "Initial commit: CF AI Memory Chat application

- Implements Llama 3.3 via Workers AI
- Uses Durable Objects for conversation memory
- Includes web-based chat interface
- Complete documentation and deployment guides"
```

### 5.2 Create GitHub Repository

1. Go to: https://github.com/new
2. Repository name: `cf_ai_memory_chat`
3. Description: "AI-powered chat with memory using Cloudflare Workers AI and Durable Objects"
4. Visibility: **Public** (required for assignment)
5. **Do NOT** initialize with README (we have one)
6. Click "Create repository"

### 5.3 Push to GitHub

Copy the commands GitHub shows you, or use these:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/cf_ai_memory_chat.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

### 5.4 Verify on GitHub

1. Visit: `https://github.com/YOUR_USERNAME/cf_ai_memory_chat`
2. Check that README.md displays correctly
3. Verify all files are present
4. Check that PROMPTS.md is visible

---

## Step 6: Final Touches (Optional, 10 minutes)

### 6.1 Add Deployed URL to README

Edit `README.md` and add after the title:

```markdown
# CF AI Memory Chat 🤖

> 🚀 **[Try it live](https://cf-ai-memory-chat.your-subdomain.workers.dev)** ← Add your URL here

An intelligent AI-powered conversational assistant...
```

Commit and push:
```powershell
git add README.md
git commit -m "Add live demo link"
git push
```

### 6.2 Add Screenshots (Recommended)

1. Create a `screenshots/` folder in your repo
2. Take screenshots:
   - Chat interface with conversation
   - AI demonstrating memory
   - Cloudflare dashboard
3. Add to README:

```markdown
## 📸 Demo

![Chat Interface](screenshots/chat-interface.png)
```

### 6.3 Create Demo GIF (Highly Recommended)

Use a tool like ScreenToGif or Kap:
1. Record sending 3-4 messages
2. Show AI remembering context
3. Save as `demo.gif`
4. Add to README:

```markdown
## 🎥 Demo

![Demo](demo.gif)
```

---

## Step 7: Submit (2 minutes)

### 7.1 Prepare Submission

Your GitHub URL should be:
```
https://github.com/YOUR_USERNAME/cf_ai_memory_chat
```

### 7.2 Verify Checklist

- [x] Repository name starts with `cf_ai_`
- [x] README.md is complete and displays properly
- [x] PROMPTS.md documents AI assistance
- [x] Application is deployed and accessible
- [x] All 4 technical requirements are met:
  - [x] LLM (Llama 3.3)
  - [x] Workflow (Workers + Durable Objects)
  - [x] User Input (Chat UI)
  - [x] Memory (Durable Objects)

### 7.3 Submit

Submit your GitHub repository URL to the assignment portal:
```
https://github.com/YOUR_USERNAME/cf_ai_memory_chat
```

---

## 🎉 You're Done!

Congratulations! You've successfully:
- ✅ Built a complete AI application
- ✅ Deployed to Cloudflare's edge network
- ✅ Published to GitHub
- ✅ Met all assignment requirements

---

## 🐛 Troubleshooting

### Issue: "npm install" fails

**Solution**:
```powershell
# Clear cache
npm cache clean --force
# Try again
npm install
```

### Issue: "wrangler login" doesn't open browser

**Solution**:
```powershell
# Use API token instead
# Get token from: https://dash.cloudflare.com/profile/api-tokens
$env:CLOUDFLARE_API_TOKEN = "your-token-here"
```

### Issue: "npm run dev" fails with Durable Objects error

**Solution**: This is expected in local dev. Durable Objects work better in production. Deploy and test there:
```powershell
npm run deploy
```

### Issue: Workers AI returns errors

**Possible causes**:
1. **Free tier limit reached** - Wait or upgrade
2. **Account not verified** - Check email
3. **Workers AI not enabled** - Check Cloudflare dashboard

**Check status**:
```powershell
npx wrangler tail
# Send a message and watch logs
```

### Issue: AI responses are slow

**Normal**: First request can take 2-5 seconds. Subsequent requests are faster due to warm start.

### Issue: Memory not working

**Verify**:
1. Check that sessionId is consistent
2. Look in browser DevTools → Application → LocalStorage
3. Should see `cf_ai_sessionId`

### Issue: Deploy fails

**Common causes**:
1. **Not logged in**: Run `npx wrangler login`
2. **Invalid wrangler.toml**: Check syntax
3. **Account issue**: Verify at dash.cloudflare.com

**Get detailed errors**:
```powershell
npx wrangler deploy --verbose
```

### Issue: GitHub push fails

**If you get authentication error**:
1. Generate Personal Access Token: https://github.com/settings/tokens
2. Use token as password when pushing

**If repository already exists**:
```powershell
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/cf_ai_memory_chat.git
git push -u origin main --force
```

---

## 📚 Additional Resources

### Cloudflare Documentation
- [Workers AI](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Workers](https://developers.cloudflare.com/workers/)

### Your Project Documentation
- `README.md` - Full project documentation
- `DEPLOYMENT.md` - Detailed deployment guide
- `ARCHITECTURE.md` - Technical architecture
- `QUICKSTART.md` - Quick reference
- `CHECKLIST.md` - Submission checklist

### Support
- [Cloudflare Discord](https://discord.gg/cloudflaredev)
- [Cloudflare Community](https://community.cloudflare.com/)
- [GitHub Issues](https://github.com/YOUR_USERNAME/cf_ai_memory_chat/issues)

---

## 🚀 Next Steps After Submission

Want to enhance your application?

1. **Add Authentication**
   - Implement Cloudflare Access
   - Add user login/registration

2. **Add Voice Input**
   - Web Speech API
   - Speech-to-text integration

3. **Add Streaming Responses**
   - Server-Sent Events
   - Real-time token streaming

4. **Add More Models**
   - Try different Workers AI models
   - A/B test responses

5. **Add Analytics**
   - Track usage patterns
   - Monitor response quality

6. **Add Export Feature**
   - Download conversation history
   - PDF generation

---

**Good luck with your submission!** 🌟

If you followed this guide, you have a production-ready, well-documented AI application that exceeds the assignment requirements.
