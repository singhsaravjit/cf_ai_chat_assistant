# Deployment Guide

This guide walks you through deploying the CF AI Memory Chat application to Cloudflare.

## Prerequisites Checklist

- ✅ Cloudflare account (sign up at https://dash.cloudflare.com/sign-up)
- ✅ Node.js v18+ installed
- ✅ Git installed
- ✅ Terminal/Command Prompt access

## Step-by-Step Deployment

### Step 1: Initial Setup

```bash
# Navigate to project directory
cd d:\cloudflareassignment\cf_ai_memory_chat

# Install dependencies
npm install

# Install Wrangler globally (optional but recommended)
npm install -g wrangler
```

### Step 2: Authenticate with Cloudflare

```bash
# Login to Cloudflare (opens browser)
npx wrangler login
```

Follow the browser prompts to authorize Wrangler.

### Step 3: Configure Your Project

The `wrangler.toml` file is already configured, but you may want to:

1. **Change the Worker name** (optional):
   ```toml
   name = "my-custom-ai-chat"
   ```

2. **Remove KV namespace** (if not using):
   ```toml
   # Comment out or remove this section
   # [[kv_namespaces]]
   # binding = "KV"
   # id = "..."
   ```

### Step 4: Test Locally

```bash
# Start local development server
npm run dev
```

Visit `http://localhost:8787` and test:
- Send messages
- Check conversation memory
- Clear history
- Verify AI responses

### Step 5: Deploy to Cloudflare

```bash
# Deploy to production
npm run deploy
```

Expected output:
```
Total Upload: XX.XX KiB / gzip: XX.XX KiB
Uploaded cf-ai-memory-chat (X.XX sec)
Published cf-ai-memory-chat (X.XX sec)
  https://cf-ai-memory-chat.<your-subdomain>.workers.dev
```

### Step 6: Test Production Deployment

Visit your deployed URL and test all features:

```bash
# Health check
curl https://cf-ai-memory-chat.<your-subdomain>.workers.dev/api/health

# Send a test message
curl -X POST https://cf-ai-memory-chat.<your-subdomain>.workers.dev/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello!", "userId": "test"}'
```

## Troubleshooting

### Issue: Wrangler login fails

**Solution**: Use the API token method:
```bash
export CLOUDFLARE_API_TOKEN=your-token-here
# or on Windows:
set CLOUDFLARE_API_TOKEN=your-token-here
```

Get your API token from: https://dash.cloudflare.com/profile/api-tokens

### Issue: Deployment fails with "Durable Objects" error

**Solution**: Durable Objects require a paid Workers plan ($5/month minimum). Upgrade at:
https://dash.cloudflare.com/

### Issue: "Workers AI not available"

**Solution**: Workers AI requires an active Cloudflare account. Check:
1. Account status at https://dash.cloudflare.com/
2. Workers AI is enabled in your account settings

### Issue: TypeScript compilation errors

**Solution**:
```bash
# Generate types
npm run cf-typegen

# Or manually
npx wrangler types
```

## Custom Domain Setup (Optional)

### 1. Add a custom route

In `wrangler.toml`, add:
```toml
routes = [
  { pattern = "chat.yourdomain.com", custom_domain = true }
]
```

### 2. Deploy with custom domain
```bash
npm run deploy
```

### 3. Configure DNS

Add a CNAME record in your DNS:
- Name: `chat`
- Target: `cf-ai-memory-chat.<your-subdomain>.workers.dev`

## Monitoring and Logs

### View live logs
```bash
npx wrangler tail
```

### View metrics
Visit: https://dash.cloudflare.com/ → Workers & Pages → cf-ai-memory-chat → Metrics

## Environment Variables (Optional)

For production configurations:

```bash
# Set secrets
npx wrangler secret put API_KEY
npx wrangler secret put OPENAI_API_KEY

# List secrets
npx wrangler secret list
```

Update `src/index.ts` to use secrets:
```typescript
const apiKey = env.API_KEY;
```

## Updating Your Deployment

```bash
# Make code changes
# ...

# Test locally
npm run dev

# Deploy updates
npm run deploy
```

## Rollback

If you need to rollback:

```bash
# View deployment history
npx wrangler deployments list

# Rollback to specific deployment
npx wrangler rollback [deployment-id]
```

## Performance Tips

1. **Enable Caching**: Add cache headers for static assets
2. **Monitor Usage**: Check Workers dashboard for request metrics
3. **Optimize Context**: Adjust conversation history size based on usage
4. **Rate Limiting**: Implement rate limiting for production

## Cost Considerations

**Free Tier Includes:**
- 100,000 requests/day
- 10ms CPU time per request
- Workers AI: 10,000 neurons/day

**Paid Plan ($5/month) Includes:**
- 10 million requests/month
- Unlimited Durable Objects
- Workers AI: 1 million neurons/month

**Estimated Costs:**
- Light usage: Free tier sufficient
- Moderate usage: $5-10/month
- Heavy usage: $10-50/month

## Security Best Practices

1. **Add Authentication**: Implement Cloudflare Access or custom auth
2. **Rate Limiting**: Use Cloudflare's rate limiting features
3. **Input Validation**: Already implemented, review regularly
4. **Monitor Logs**: Set up alerts for suspicious activity

## Next Steps

- ✅ Deploy the application
- ✅ Test all features
- ✅ Share the GitHub repository URL
- ✅ Monitor performance and usage
- 🎯 Add custom features
- 🎯 Implement authentication
- 🎯 Add more AI models

## Support Resources

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Workers AI Docs](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects Docs](https://developers.cloudflare.com/durable-objects/)
- [Community Discord](https://discord.gg/cloudflaredev)

---

**Congratulations!** 🎉 Your AI chat application is now live on Cloudflare's global network!
