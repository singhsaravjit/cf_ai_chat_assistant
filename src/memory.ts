// Durable Object for managing conversation memory
export interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface ConversationState {
  messages: ConversationMessage[];
  userId: string;
  createdAt: number;
  lastActivity: number;
}

export class ConversationMemory {
  private state: DurableObjectState;
  private conversation: ConversationState;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.conversation = {
      messages: [],
      userId: '',
      createdAt: Date.now(),
      lastActivity: Date.now()
    };
  }

  async fetch(request: Request): Promise<Response> {
    // Initialize state from storage
    await this.initializeState();

    const url = new URL(request.url);
    const path = url.pathname;

    // Handle different endpoints
    if (request.method === 'POST' && path === '/message') {
      return this.handleAddMessage(request);
    } else if (request.method === 'GET' && path === '/history') {
      return this.handleGetHistory();
    } else if (request.method === 'DELETE' && path === '/clear') {
      return this.handleClearHistory();
    } else if (request.method === 'GET' && path === '/summary') {
      return this.handleGetSummary();
    }

    return new Response('Not Found', { status: 404 });
  }

  private async initializeState() {
    const stored = await this.state.storage.get<ConversationState>('conversation');
    if (stored) {
      this.conversation = stored;
    }
  }

  private async saveState() {
    this.conversation.lastActivity = Date.now();
    await this.state.storage.put('conversation', this.conversation);
  }

  private async handleAddMessage(request: Request): Promise<Response> {
    try {
      const { role, content, userId } = await request.json();

      if (!content || !role) {
        return new Response(JSON.stringify({ error: 'Missing required fields' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Initialize userId if this is the first message
      if (!this.conversation.userId && userId) {
        this.conversation.userId = userId;
      }

      const message: ConversationMessage = {
        role,
        content,
        timestamp: Date.now()
      };

      this.conversation.messages.push(message);

      // Keep only last 50 messages to prevent storage overflow
      if (this.conversation.messages.length > 50) {
        this.conversation.messages = this.conversation.messages.slice(-50);
      }

      await this.saveState();

      return new Response(JSON.stringify({ success: true, messageCount: this.conversation.messages.length }), {
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: 'Invalid request body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  private async handleGetHistory(): Promise<Response> {
    return new Response(JSON.stringify({
      messages: this.conversation.messages,
      messageCount: this.conversation.messages.length,
      createdAt: this.conversation.createdAt,
      lastActivity: this.conversation.lastActivity
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  private async handleClearHistory(): Promise<Response> {
    this.conversation.messages = [];
    await this.saveState();

    return new Response(JSON.stringify({ success: true, cleared: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  private async handleGetSummary(): Promise<Response> {
    const messageCount = this.conversation.messages.length;
    const userMessages = this.conversation.messages.filter(m => m.role === 'user').length;
    const assistantMessages = this.conversation.messages.filter(m => m.role === 'assistant').length;
    const conversationDuration = this.conversation.lastActivity - this.conversation.createdAt;

    return new Response(JSON.stringify({
      totalMessages: messageCount,
      userMessages,
      assistantMessages,
      conversationDuration,
      createdAt: this.conversation.createdAt,
      lastActivity: this.conversation.lastActivity
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
