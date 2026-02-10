import { AIProviderConfig, APIResponse, ChatMessage } from '@/types';
import { SecurityManager } from '@/utils/security';
import { TokenManager } from '@/utils/tokenManager';

export class APIService {
  private providers: Map<string, AIProviderConfig> = new Map();
  private securityManager: SecurityManager;
  private tokenManager: TokenManager;
  private requestQueue: Map<string, Promise<any>> = new Map();
  private rateLimits: Map<string, { requests: number; resetTime: number }> = new Map();

  constructor(securityManager: SecurityManager, tokenManager: TokenManager) {
    this.securityManager = securityManager;
    this.tokenManager = tokenManager;
  }

  /**
   * Adds or updates a provider configuration
   */
  addProvider(config: AIProviderConfig): void {
    // Validate API key
    const validation = this.securityManager.validateApiKey(config.type, config.apiKey);
    if (!validation.isValid) {
      throw new Error(`Invalid API key: ${validation.error}`);
    }

    // Sanitize all inputs
    config.name = this.securityManager.sanitizeInput(config.name);
    config.model = this.securityManager.sanitizeInput(config.model);
    
    this.providers.set(config.id, config);
  }

  /**
   * Removes a provider configuration
   */
  removeProvider(providerId: string): void {
    this.providers.delete(providerId);
    this.requestQueue.delete(providerId);
    this.rateLimits.delete(providerId);
  }

  /**
   * Gets a provider configuration
   */
  getProvider(providerId: string): AIProviderConfig | null {
    return this.providers.get(providerId) || null;
  }

  /**
   * Gets all configured providers
   */
  getAllProviders(): AIProviderConfig[] {
    return Array.from(this.providers.values());
  }

  /**
   * Tests connection to a provider
   */
  async testConnection(providerId: string): Promise<{
    success: boolean;
    message: string;
    responseTime: number;
  }> {
    const provider = this.getProvider(providerId);
    if (!provider) {
      return { success: false, message: 'Provider not found', responseTime: 0 };
    }

    const startTime = Date.now();
    
    try {
      const testMessage: ChatMessage = {
        id: `test-${Date.now()}`,
        role: 'user',
        content: 'Hello, this is a connection test.',
        timestamp: new Date()
      };

      const response = await this.sendMessage(providerId, [testMessage], {
        maxTokens: 50,
        temperature: 0.1
      });

      const responseTime = Date.now() - startTime;

      // Update provider status
      provider.connectionTest = {
        status: response.success ? 'success' : 'failed',
        message: response.success ? 'Connection successful' : response.error?.message,
        timestamp: new Date()
      };

      return {
        success: response.success,
        message: provider.connectionTest.message || 'Unknown error',
        responseTime
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      provider.connectionTest = {
        status: 'failed',
        message: (error as Error).message,
        timestamp: new Date()
      };

      return {
        success: false,
        message: (error as Error).message,
        responseTime
      };
    }
  }

  /**
   * Sends a message to an AI provider
   */
  async sendMessage(
    providerId: string,
    messages: ChatMessage[],
    options: {
      maxTokens?: number;
      temperature?: number;
      stream?: boolean;
      framework?: string;
    } = {}
  ): Promise<APIResponse<ChatMessage>> {
    const provider = this.getProvider(providerId);
    if (!provider) {
      return {
        success: false,
        error: { code: 'PROVIDER_NOT_FOUND', message: 'Provider not configured' }
      };
    }

    // Check rate limiting
    if (!this.checkRateLimit(providerId)) {
      return {
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Rate limit exceeded' }
      };
    }

    const startTime = Date.now();

    try {
      // Add provider-specific system prompt
      const enhancedMessages = this.enhanceMessagesWithFramework(messages, options.framework);
      
      // Send request based on provider type
      let response: any;
      switch (provider.type) {
        case 'openai':
          response = await this.sendToOpenAI(provider, enhancedMessages, options);
          break;
        case 'anthropic':
          response = await this.sendToAnthropic(provider, enhancedMessages, options);
          break;
        case 'google':
          response = await this.sendToGoogle(provider, enhancedMessages, options);
          break;
        case 'groq':
          response = await this.sendToGroq(provider, enhancedMessages, options);
          break;
        case 'custom':
          response = await this.sendToCustom(provider, enhancedMessages, options);
          break;
        default:
          throw new Error(`Unsupported provider type: ${provider.type}`);
      }

      const responseTime = Date.now() - startTime;

      if (!response.success) {
        return response;
      }

      // Create assistant message
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.data.content,
        timestamp: new Date(),
        tokens: response.metadata?.tokens?.total || 0,
        model: provider.model,
        metadata: {
          providerId: provider.id,
          sentiment: this.analyzeSentiment(response.data.content),
          urgency: this.detectUrgency(response.data.content)
        }
      };

      // Update provider stats
      this.updateProviderStats(providerId, responseTime, true);

      return {
        success: true,
        data: assistantMessage,
        metadata: {
          ...response.metadata,
          timestamp: new Date(),
          provider: provider.name,
          model: provider.model,
          tokens: {
            input: this.calculateInputTokens(enhancedMessages, providerId),
            output: response.metadata?.tokens?.output || 0,
            total: (response.metadata?.tokens?.total || 0)
          },
          responseTime
        }
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.updateProviderStats(providerId, responseTime, false);

      return {
        success: false,
        error: {
          code: 'API_ERROR',
          message: (error as Error).message,
          details: error
        },
        metadata: {
          timestamp: new Date(),
          provider: provider.name,
          model: provider.model,
          tokens: { input: 0, output: 0, total: 0 },
          responseTime
        }
      };
    }
  }

  /**
   * Sends request to OpenAI API
   */
  private async sendToOpenAI(
    provider: AIProviderConfig,
    messages: ChatMessage[],
    options: any
  ): Promise<APIResponse<any>> {
    const url = 'https://api.openai.com/v1/chat/completions';
    
    const payload = {
      model: provider.model,
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      max_tokens: options.maxTokens || provider.maxTokens,
      temperature: options.temperature || provider.temperature,
      stream: options.stream || false
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return {
        success: false,
        error: {
          code: `OPENAI_${response.status}`,
          message: error.error?.message || `HTTP ${response.status}`,
          details: error
        }
      };
    }

    const data = await response.json();

    return {
      success: true,
      data: {
        content: data.choices[0].message.content
      },
      metadata: {
        tokens: data.usage
      }
    };
  }

  /**
   * Sends request to Anthropic API
   */
  private async sendToAnthropic(
    provider: AIProviderConfig,
    messages: ChatMessage[],
    options: any
  ): Promise<APIResponse<any>> {
    const url = 'https://api.anthropic.com/v1/messages';
    
    // Convert messages format for Anthropic
    const systemMessage = messages.find(m => m.role === 'system');
    const conversationMessages = messages.filter(m => m.role !== 'system');

    const payload = {
      model: provider.model,
      max_tokens: options.maxTokens || provider.maxTokens,
      temperature: options.temperature || provider.temperature,
      system: systemMessage?.content || '',
      messages: conversationMessages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': provider.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return {
        success: false,
        error: {
          code: `ANTHROPIC_${response.status}`,
          message: error.error?.message || `HTTP ${response.status}`,
          details: error
        }
      };
    }

    const data = await response.json();

    return {
      success: true,
      data: {
        content: data.content[0].text
      },
      metadata: {
        tokens: data.usage
      }
    };
  }

  /**
   * Sends request to Google API
   */
  private async sendToGoogle(
    provider: AIProviderConfig,
    messages: ChatMessage[],
    options: any
  ): Promise<APIResponse<any>> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${provider.model}:generateContent?key=${provider.apiKey}`;
    
    const payload = {
      contents: [{
        parts: [{
          text: messages.map(msg => `${msg.role}: ${msg.content}`).join('\n\n')
        }]
      }],
      generationConfig: {
        maxOutputTokens: options.maxTokens || provider.maxTokens,
        temperature: options.temperature || provider.temperature
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return {
        success: false,
        error: {
          code: `GOOGLE_${response.status}`,
          message: error.error?.message || `HTTP ${response.status}`,
          details: error
        }
      };
    }

    const data = await response.json();

    return {
      success: true,
      data: {
        content: data.candidates[0].content.parts[0].text
      },
      metadata: {
        tokens: data.usageMetadata
      }
    };
  }

  /**
   * Sends request to Groq API
   */
  private async sendToGroq(
    provider: AIProviderConfig,
    messages: ChatMessage[],
    options: any
  ): Promise<APIResponse<any>> {
    const url = 'https://api.groq.com/openai/v1/chat/completions';
    
    const payload = {
      model: provider.model,
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      max_tokens: options.maxTokens || provider.maxTokens,
      temperature: options.temperature || provider.temperature
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return {
        success: false,
        error: {
          code: `GROQ_${response.status}`,
          message: error.error?.message || `HTTP ${response.status}`,
          details: error
        }
      };
    }

    const data = await response.json();

    return {
      success: true,
      data: {
        content: data.choices[0].message.content
      },
      metadata: {
        tokens: data.usage
      }
    };
  }

  /**
   * Sends request to custom API endpoint
   */
  private async sendToCustom(
    provider: AIProviderConfig,
    messages: ChatMessage[],
    options: any
  ): Promise<APIResponse<any>> {
    if (!provider.baseUrl) {
      throw new Error('Custom provider requires baseUrl');
    }

    const payload = {
      model: provider.model,
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      max_tokens: options.maxTokens || provider.maxTokens,
      temperature: options.temperature || provider.temperature
    };

    const response = await fetch(provider.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.text();
      return {
        success: false,
        error: {
          code: `CUSTOM_${response.status}`,
          message: error || `HTTP ${response.status}`
        }
      };
    }

    const data = await response.json();

    return {
      success: true,
      data: {
        content: data.choices?.[0]?.message?.content || data.content || data.response
      },
      metadata: {
        tokens: data.usage || {}
      }
    };
  }

  /**
   * Enhances messages with clinical framework
   */
  private enhanceMessagesWithFramework(messages: ChatMessage[], framework?: string): ChatMessage[] {
    if (!framework) return messages;

    const frameworkPrompts: Record<string, string> = {
      jungian: `You are a therapeutic AI assistant using Jungian Analysis principles. Focus on exploring the unconscious patterns, archetypes, and personal mythology. Help the user understand their shadow, persona, and individuation process. Be insightful about dreams, symbols, and collective unconscious themes.`,
      cbt: `You are a therapeutic AI assistant using Cognitive Behavioral Therapy (CBT) principles. Help identify negative thought patterns, challenge distorted thinking, and develop healthy coping strategies. Focus on the connection between thoughts, emotions, and behaviors. Be practical and goal-oriented.`,
      crisis: `You are a therapeutic AI assistant trained in crisis intervention. Prioritize safety, assess risk factors, provide immediate support, and connect to appropriate resources. Be calm, non-judgmental, and focus on stabilization and safety planning.`,
      integrative: `You are a therapeutic AI assistant using an integrative approach. Draw from multiple therapeutic modalities including CBT, humanistic, psychodynamic, and mindfulness-based approaches. Tailor your response to the individual's unique needs and presentation.`
    };

    const systemPrompt = frameworkPrompts[framework];
    if (!systemPrompt) return messages;

    // Check if we already have a system message
    const existingSystemMessage = messages.find(msg => msg.role === 'system');
    if (existingSystemMessage) {
      // Update existing system message
      return messages.map(msg => 
        msg.role === 'system' 
          ? { ...msg, content: `${systemPrompt}\n\n${msg.content}` }
          : msg
      );
    } else {
      // Add new system message
      return [{
        id: `system-${Date.now()}`,
        role: 'system',
        content: systemPrompt,
        timestamp: new Date()
      }, ...messages];
    }
  }

  /**
   * Calculates input tokens for messages
   */
  private calculateInputTokens(messages: ChatMessage[], providerId: string): number {
    return messages.reduce((total, message) => 
      total + this.tokenManager.estimateTokenCount(message.content, providerId), 0
    );
  }

  /**
   * Analyzes sentiment of text
   */
  private analyzeSentiment(content: string): 'positive' | 'neutral' | 'negative' {
    const positiveWords = ['good', 'great', 'excellent', 'happy', 'joy', 'love', 'wonderful', 'amazing'];
    const negativeWords = ['bad', 'terrible', 'awful', 'sad', 'depressed', 'hate', 'horrible', 'awful'];
    
    const lowerContent = content.toLowerCase();
    const positiveCount = positiveWords.filter(word => lowerContent.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerContent.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  /**
   * Detects urgency level in content
   */
  private detectUrgency(content: string): 'low' | 'medium' | 'high' | 'critical' {
    const criticalWords = ['suicide', 'kill myself', 'end it all', 'no reason to live'];
    const highWords = ['really bad', 'can\'t take it anymore', 'worthless', 'better off dead'];
    const mediumWords = ['struggling', 'difficult', 'overwhelming', 'hard to cope'];
    
    const lowerContent = content.toLowerCase();
    
    if (criticalWords.some(word => lowerContent.includes(word))) return 'critical';
    if (highWords.some(word => lowerContent.includes(word))) return 'high';
    if (mediumWords.some(word => lowerContent.includes(word))) return 'medium';
    return 'low';
  }

  /**
   * Checks rate limiting for a provider
   */
  private checkRateLimit(providerId: string): boolean {
    const limits = this.rateLimits.get(providerId);
    if (!limits) return true;

    const now = Date.now();
    if (now > limits.resetTime) {
      this.rateLimits.set(providerId, { requests: 1, resetTime: now + 60000 }); // 1 minute reset
      return true;
    }

    if (limits.requests >= 60) { // 60 requests per minute
      return false;
    }

    limits.requests++;
    return true;
  }

  /**
   * Updates provider statistics
   */
  private updateProviderStats(
    providerId: string, 
    responseTime: number, 
    success: boolean
  ): void {
    // This would update provider performance metrics
    // Implementation would depend on how you want to track this data
    console.log(`Provider ${providerId}: ${success ? 'success' : 'failure'} in ${responseTime}ms`);
  }

  /**
   * Gets provider health status
   */
  getProviderHealth(providerId: string): {
    isHealthy: boolean;
    lastCheck: Date | null;
    errorRate: number;
    averageResponseTime: number;
  } {
    const provider = this.getProvider(providerId);
    if (!provider) {
      return {
        isHealthy: false,
        lastCheck: null,
        errorRate: 1,
        averageResponseTime: 0
      };
    }

    const connectionTest = provider.connectionTest;
    const lastCheck = connectionTest?.timestamp || null;
    const isHealthy = connectionTest?.status === 'success';

    return {
      isHealthy,
      lastCheck,
      errorRate: isHealthy ? 0 : 1,
      averageResponseTime: 0 // Would calculate from actual metrics
    };
  }
}

export default APIService;
