import { ConversationMemory, ConversationMessage } from './memory';

export interface Env {
  AI: Ai;
  CONVERSATION_MEMORY: DurableObjectNamespace;
}

export { ConversationMemory };

interface ChatRequest {
  message: string;
  userId?: string;
  sessionId?: string;
}

interface ChatResponse {
  response: string;
  conversationId: string;
  messageCount: number;
  model: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Enable CORS
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // Serve the chat UI on the root path
      if (path === '/' && request.method === 'GET') {
        return new Response(getChatHTML(), {
          headers: { 'Content-Type': 'text/html', ...corsHeaders }
        });
      }

      // API endpoint for chat
      if (path === '/api/chat' && request.method === 'POST') {
        return await handleChat(request, env, corsHeaders);
      }

      // API endpoint for conversation history
      if (path === '/api/history' && request.method === 'GET') {
        return await handleGetHistory(request, env, corsHeaders);
      }

      // API endpoint to clear history
      if (path === '/api/clear' && request.method === 'POST') {
        return await handleClearHistory(request, env, corsHeaders);
      }

      // Health check endpoint
      if (path === '/api/health' && request.method === 'GET') {
        return new Response(JSON.stringify({ status: 'healthy', timestamp: Date.now() }), {
          headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
      }

      return new Response('Not Found', { status: 404, headers: corsHeaders });
    } catch (error) {
      console.error('Error:', error);
      return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders }
      });
    }
  }
};

async function handleChat(request: Request, env: Env, corsHeaders: Record<string, string>): Promise<Response> {
  try {
    const body: ChatRequest = await request.json();
    const { message, userId = 'anonymous', sessionId } = body;

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders }
      });
    }

    // Get or create conversation ID
    const conversationId = sessionId || userId || crypto.randomUUID();

    // Get Durable Object instance for this conversation
    const id = env.CONVERSATION_MEMORY.idFromName(conversationId);
    const stub = env.CONVERSATION_MEMORY.get(id);

    // Get conversation history
    const historyResponse = await stub.fetch('https://fake-host/history');
    const historyData = await historyResponse.json() as { messages: ConversationMessage[] };
    const conversationHistory = historyData.messages || [];

    // Prepare messages for LLM (include conversation context)
    const systemPrompt: ConversationMessage = {
      role: 'system',
      content: 'You are a helpful AI assistant with memory of past conversations. Be friendly, informative, and remember context from previous messages in this conversation.',
      timestamp: Date.now()
    };

    // Take last 10 messages for context (to avoid token limits)
    const recentHistory = conversationHistory.slice(-10);
    const messages = [
      systemPrompt,
      ...recentHistory,
      { role: 'user' as const, content: message, timestamp: Date.now() }
    ];

    // Call Workers AI with Llama 3.3
    const aiResponse = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      stream: false
    });

    // Extract response text
    const responseText = (aiResponse as any).response || 'I apologize, but I could not generate a response.';

    // Save user message to memory
    await stub.fetch('https://fake-host/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'user',
        content: message,
        userId
      })
    });

    // Save assistant response to memory
    await stub.fetch('https://fake-host/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'assistant',
        content: responseText,
        userId
      })
    });

    // Get updated message count
    const updatedHistory = await stub.fetch('https://fake-host/history');
    const updatedData = await updatedHistory.json() as { messageCount: number };

    const response: ChatResponse = {
      response: responseText,
      conversationId,
      messageCount: updatedData.messageCount,
      model: 'llama-3.3-70b-instruct'
    };

    return new Response(JSON.stringify(response), {
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    });
  } catch (error) {
    console.error('Chat error:', error);
    return new Response(JSON.stringify({ error: 'Failed to process chat request', details: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    });
  }
}

async function handleGetHistory(request: Request, env: Env, corsHeaders: Record<string, string>): Promise<Response> {
  try {
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId') || url.searchParams.get('userId') || 'anonymous';

    const id = env.CONVERSATION_MEMORY.idFromName(sessionId);
    const stub = env.CONVERSATION_MEMORY.get(id);

    const response = await stub.fetch('https://fake-host/history');
    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch history' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    });
  }
}

async function handleClearHistory(request: Request, env: Env, corsHeaders: Record<string, string>): Promise<Response> {
  try {
    const body = await request.json() as { sessionId?: string; userId?: string };
    const sessionId = body.sessionId || body.userId || 'anonymous';

    const id = env.CONVERSATION_MEMORY.idFromName(sessionId);
    const stub = env.CONVERSATION_MEMORY.get(id);

    await stub.fetch('https://fake-host/clear', { method: 'DELETE' });

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to clear history' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    });
  }
}

// Simple chat UI
function getChatHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CF AI Memory Chat</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            width: 100%;
            max-width: 800px;
            height: 90vh;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            text-align: center;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }
        .header h1 {
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 5px;
        }
        .header p {
            font-size: 14px;
            opacity: 0.9;
        }
        .info {
            background: #f8f9fa;
            padding: 10px 20px;
            border-bottom: 1px solid #e0e0e0;
            font-size: 13px;
            color: #666;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .info button {
            background: #dc3545;
            color: white;
            border: none;
            padding: 5px 15px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 500;
            transition: background 0.3s;
        }
        .info button:hover {
            background: #c82333;
        }
        .chat-container {
            flex: 1;
            overflow-y: auto;
            padding: 20px;
            background: #f8f9fa;
        }
        .message {
            margin-bottom: 16px;
            display: flex;
            animation: fadeIn 0.3s;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .message.user {
            justify-content: flex-end;
        }
        .message-content {
            max-width: 70%;
            padding: 12px 16px;
            border-radius: 12px;
            word-wrap: break-word;
        }
        .message.user .message-content {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-bottom-right-radius: 4px;
        }
        .message.assistant .message-content {
            background: white;
            color: #333;
            border: 1px solid #e0e0e0;
            border-bottom-left-radius: 4px;
        }
        .input-container {
            padding: 20px;
            background: white;
            border-top: 1px solid #e0e0e0;
            display: flex;
            gap: 10px;
        }
        .input-container input {
            flex: 1;
            padding: 12px 16px;
            border: 2px solid #e0e0e0;
            border-radius: 24px;
            font-size: 15px;
            outline: none;
            transition: border-color 0.3s;
        }
        .input-container input:focus {
            border-color: #667eea;
        }
        .input-container button {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 12px 32px;
            border-radius: 24px;
            cursor: pointer;
            font-size: 15px;
            font-weight: 600;
            transition: transform 0.2s, box-shadow 0.3s;
        }
        .input-container button:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
        .input-container button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
            transform: none;
        }
        .loading {
            display: none;
            text-align: center;
            padding: 10px;
            color: #666;
        }
        .loading.active {
            display: block;
        }
        .typing-indicator {
            display: flex;
            gap: 4px;
            padding: 12px 16px;
            background: white;
            border: 1px solid #e0e0e0;
            border-radius: 12px;
            border-bottom-left-radius: 4px;
            width: fit-content;
        }
        .typing-indicator span {
            width: 8px;
            height: 8px;
            background: #667eea;
            border-radius: 50%;
            animation: typing 1.4s infinite;
        }
        .typing-indicator span:nth-child(2) {
            animation-delay: 0.2s;
        }
        .typing-indicator span:nth-child(3) {
            animation-delay: 0.4s;
        }
        @keyframes typing {
            0%, 60%, 100% { transform: translateY(0); }
            30% { transform: translateY(-10px); }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🤖 CF AI Memory Chat</h1>
            <p>Powered by Cloudflare Workers AI (Llama 3.3) with Persistent Memory</p>
        </div>
        <div class="info">
            <span>Messages: <strong id="messageCount">0</strong> | Session: <strong id="sessionId">Loading...</strong></span>
            <button onclick="clearHistory()">Clear History</button>
        </div>
        <div class="chat-container" id="chatContainer">
            <div class="message assistant">
                <div class="message-content">
                    👋 Hello! I'm your AI assistant with memory. I can remember our conversation and provide context-aware responses. Ask me anything!
                </div>
            </div>
        </div>
        <div class="input-container">
            <input type="text" id="messageInput" placeholder="Type your message..." onkeypress="handleKeyPress(event)">
            <button onclick="sendMessage()" id="sendButton">Send</button>
        </div>
    </div>

    <script>
        let sessionId = localStorage.getItem('cf_ai_sessionId') || crypto.randomUUID();
        localStorage.setItem('cf_ai_sessionId', sessionId);
        document.getElementById('sessionId').textContent = sessionId.substring(0, 8) + '...';

        // Load conversation history on page load
        loadHistory();

        async function loadHistory() {
            try {
                const response = await fetch(\`/api/history?sessionId=\${sessionId}\`);
                const data = await response.json();
                
                if (data.messages && data.messages.length > 0) {
                    const chatContainer = document.getElementById('chatContainer');
                    chatContainer.innerHTML = '';
                    
                    data.messages.forEach(msg => {
                        if (msg.role !== 'system') {
                            addMessageToUI(msg.content, msg.role);
                        }
                    });
                    
                    updateMessageCount(data.messageCount);
                }
            } catch (error) {
                console.error('Failed to load history:', error);
            }
        }

        async function sendMessage() {
            const input = document.getElementById('messageInput');
            const message = input.value.trim();
            
            if (!message) return;
            
            // Disable input while processing
            const sendButton = document.getElementById('sendButton');
            input.disabled = true;
            sendButton.disabled = true;
            
            // Add user message to UI
            addMessageToUI(message, 'user');
            input.value = '';
            
            // Show typing indicator
            const typingDiv = document.createElement('div');
            typingDiv.className = 'message assistant';
            typingDiv.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
            document.getElementById('chatContainer').appendChild(typingDiv);
            scrollToBottom();
            
            try {
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message, sessionId })
                });
                
                const data = await response.json();
                
                // Remove typing indicator
                typingDiv.remove();
                
                if (data.response) {
                    addMessageToUI(data.response, 'assistant');
                    updateMessageCount(data.messageCount);
                } else {
                    addMessageToUI('Sorry, I encountered an error. Please try again.', 'assistant');
                }
            } catch (error) {
                console.error('Error:', error);
                typingDiv.remove();
                addMessageToUI('Sorry, there was an error connecting to the AI. Please try again.', 'assistant');
            } finally {
                input.disabled = false;
                sendButton.disabled = false;
                input.focus();
            }
        }

        function addMessageToUI(message, role) {
            const chatContainer = document.getElementById('chatContainer');
            const messageDiv = document.createElement('div');
            messageDiv.className = \`message \${role}\`;
            messageDiv.innerHTML = \`<div class="message-content">\${escapeHtml(message)}</div>\`;
            chatContainer.appendChild(messageDiv);
            scrollToBottom();
        }

        function updateMessageCount(count) {
            document.getElementById('messageCount').textContent = count;
        }

        function scrollToBottom() {
            const chatContainer = document.getElementById('chatContainer');
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        function handleKeyPress(event) {
            if (event.key === 'Enter') {
                sendMessage();
            }
        }

        async function clearHistory() {
            if (!confirm('Are you sure you want to clear the conversation history?')) {
                return;
            }
            
            try {
                await fetch('/api/clear', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sessionId })
                });
                
                // Clear UI
                const chatContainer = document.getElementById('chatContainer');
                chatContainer.innerHTML = \`
                    <div class="message assistant">
                        <div class="message-content">
                            Conversation history cleared! Start a new conversation.
                        </div>
                    </div>
                \`;
                updateMessageCount(0);
            } catch (error) {
                console.error('Failed to clear history:', error);
                alert('Failed to clear history. Please try again.');
            }
        }

        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }
    </script>
</body>
</html>`;
}
