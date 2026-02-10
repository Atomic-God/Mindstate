import { AIProviderConfig, ChatMessage } from '@/types';

export class TokenManager {
  private providerConfigs: Map<string, AIProviderConfig> = new Map();

  /**
   * Adds a provider configuration
   */
  addProviderConfig(config: AIProviderConfig): void {
    this.providerConfigs.set(config.id, config);
  }

  /**
   * Estimates token count for a message (approximate)
   */
  estimateTokenCount(text: string, providerId: string): number {
    const config = this.providerConfigs.get(providerId);
    if (!config) {
      return this.estimateTokenCountBasic(text);
    }

    return this.estimateTokenCountProviderSpecific(text, config.type);
  }

  /**
   * Basic token estimation (roughly 4 characters = 1 token)
   */
  private estimateTokenCountBasic(text: string): number {
    return Math.ceil(text.length / 4);
  }

  /**
   * Provider-specific token estimation
   */
  private estimateTokenCountProviderSpecific(text: string, provider: string): number {
    // Different providers have slightly different tokenization
    switch (provider) {
      case 'openai':
        return Math.ceil(text.length / 3.8);
      case 'anthropic':
        return Math.ceil(text.length / 3.9);
      case 'google':
        return Math.ceil(text.length / 4.1);
      case 'groq':
        return Math.ceil(text.length / 3.7);
      default:
        return this.estimateTokenCountBasic(text);
    }
  }

  /**
   * Calculates total tokens for a conversation
   */
  calculateConversationTokens(messages: ChatMessage[], providerId: string): {
    total: number;
    byRole: Record<string, number>;
    breakdown: Array<{ message: ChatMessage; tokens: number }>;
  } {
    const breakdown: Array<{ message: ChatMessage; tokens: number }> = [];
    const byRole: Record<string, number> = {};
    let total = 0;

    messages.forEach(message => {
      const tokens = this.estimateTokenCount(message.content, providerId);
      breakdown.push({ message, tokens });
      
      byRole[message.role] = (byRole[message.role] || 0) + tokens;
      total += tokens;
    });

    return { total, byRole, breakdown };
  }

  /**
   * Optimizes conversation context to fit within token limits
   */
  optimizeContext(
    messages: ChatMessage[], 
    providerId: string, 
    maxTokens: number,
    preserveSystemMessage: boolean = true,
    preserveRecentMessages: number = 10
  ): {
    optimizedMessages: ChatMessage[];
    removedMessages: ChatMessage[];
    totalTokens: number;
  } {
    const currentTokens = this.calculateConversationTokens(messages, providerId);
    
    if (currentTokens.total <= maxTokens) {
      return {
        optimizedMessages: [...messages],
        removedMessages: [],
        totalTokens: currentTokens.total
      };
    }

    const messagesCopy = [...messages];
    const removedMessages: ChatMessage[] = [];
    
    // Always preserve system messages
    let systemMessages: ChatMessage[] = [];
    if (preserveSystemMessage) {
      systemMessages = messagesCopy.filter(msg => msg.role === 'system');
    }

    // Remove old non-system messages until we fit within limit
    while (
      messagesCopy.length > preserveRecentMessages + systemMessages.length &&
      this.calculateConversationTokens(messagesCopy, providerId).total > maxTokens
    ) {
      // Remove the oldest non-system message
      const nonSystemIndex = messagesCopy.findIndex(msg => msg.role !== 'system');
      if (nonSystemIndex !== -1) {
        const removed = messagesCopy.splice(nonSystemIndex, 1)[0];
        removedMessages.push(removed);
      } else {
        break;
      }
    }

    // If still over limit, remove from the middle (keeping recent and system)
    if (this.calculateConversationTokens(messagesCopy, providerId).total > maxTokens) {
      const recentCount = Math.min(preserveRecentMessages, messagesCopy.length);
      const recent = messagesCopy.slice(-recentCount);
      const system = messagesCopy.filter(msg => msg.role === 'system');
      const optimized = [...system, ...recent];
      
      const removed = messagesCopy.filter(msg => !optimized.includes(msg));
      removedMessages.push(...removed);
      
      return {
        optimizedMessages: optimized,
        removedMessages,
        totalTokens: this.calculateConversationTokens(optimized, providerId).total
      };
    }

    return {
      optimizedMessages: messagesCopy,
      removedMessages,
      totalTokens: this.calculateConversationTokens(messagesCopy, providerId).total
    };
  }

  /**
   * Smart token pruning based on conversation context
   */
  smartPrune(
    messages: ChatMessage[],
    providerId: string,
    maxTokens: number,
    strategy: 'balanced' | 'summarize' | 'preserve-recent' = 'balanced'
  ): {
    prunedMessages: ChatMessage[];
    summaryTokens: number;
    strategy: string;
  } {
    const totalTokens = this.calculateConversationTokens(messages, providerId);
    
    if (totalTokens.total <= maxTokens) {
      return {
        prunedMessages: messages,
        summaryTokens: 0,
        strategy: 'no-pruning-needed'
      };
    }

    switch (strategy) {
      case 'preserve-recent':
        return this.preserveRecentStrategy(messages, providerId, maxTokens);
      case 'summarize':
        return this.summarizeStrategy(messages, providerId, maxTokens);
      case 'balanced':
      default:
        return this.balancedStrategy(messages, providerId, maxTokens);
    }
  }

  /**
   * Preserves recent messages strategy
   */
  private preserveRecentStrategy(
    messages: ChatMessage[],
    providerId: string,
    maxTokens: number
  ): {
    prunedMessages: ChatMessage[];
    summaryTokens: number;
    strategy: string;
  } {
    const recentMessages = messages.slice(-10); // Keep last 10 messages
    const systemMessages = messages.filter(msg => msg.role === 'system');
    
    const finalMessages = [...systemMessages, ...recentMessages];
    const summaryTokens = this.calculateConversationTokens(messages, providerId).total -
                         this.calculateConversationTokens(finalMessages, providerId).total;
    
    return {
      prunedMessages: finalMessages,
      summaryTokens,
      strategy: 'preserve-recent'
    };
  }

  /**
   * Summarize strategy (creates a summary of old messages)
   */
  private summarizeStrategy(
    messages: ChatMessage[],
    providerId: string,
    maxTokens: number
  ): {
    prunedMessages: ChatMessage[];
    summaryTokens: number;
    strategy: string;
  } {
    const systemMessages = messages.filter(msg => msg.role === 'system');
    const conversationMessages = messages.filter(msg => msg.role !== 'system');
    
    if (conversationMessages.length <= 5) {
      return {
        prunedMessages: messages,
        summaryTokens: 0,
        strategy: 'no-summarization-needed'
      };
    }
    
    // Create a summary of the conversation so far
    const summaryMessage: ChatMessage = {
      id: `summary-${Date.now()}`,
      role: 'system',
      content: this.generateConversationSummary(conversationMessages),
      timestamp: new Date(),
      tokens: this.estimateTokenCount(this.generateConversationSummary(conversationMessages), providerId)
    };
    
    const recentMessages = conversationMessages.slice(-3); // Keep last 3 messages
    const prunedMessages = [...systemMessages, summaryMessage, ...recentMessages];
    
    const originalTokens = this.calculateConversationTokens(messages, providerId).total;
    const prunedTokens = this.calculateConversationTokens(prunedMessages, providerId).total;
    
    return {
      prunedMessages,
      summaryTokens: originalTokens - prunedTokens,
      strategy: 'summarize'
    };
  }

  /**
   * Balanced strategy (keeps system, recent, and important messages)
   */
  private balancedStrategy(
    messages: ChatMessage[],
    providerId: string,
    maxTokens: number
  ): {
    prunedMessages: ChatMessage[];
    summaryTokens: number;
    strategy: string;
  } {
    const systemMessages = messages.filter(msg => msg.role === 'system');
    const conversationMessages = messages.filter(msg => msg.role !== 'system');
    
    if (conversationMessages.length <= 6) {
      return {
        prunedMessages: messages,
        summaryTokens: 0,
        strategy: 'no-pruning-needed'
      };
    }
    
    // Keep first message (often contains important context)
    const firstMessage = conversationMessages[0];
    const lastMessages = conversationMessages.slice(-5); // Keep last 5 messages
    
    // Add a summary if we removed a significant number of messages
    const removedCount = conversationMessages.length - lastMessages.length - 1;
    let summaryMessage: ChatMessage | null = null;
    
    if (removedCount > 2) {
      summaryMessage = {
        id: `summary-${Date.now()}`,
        role: 'system',
        content: this.generateConversationSummary(conversationMessages.slice(1, -5)),
        timestamp: new Date(),
        tokens: this.estimateTokenCount(this.generateConversationSummary(conversationMessages.slice(1, -5)), providerId)
      };
    }
    
    const keptMessages = [firstMessage];
    if (summaryMessage) keptMessages.push(summaryMessage);
    keptMessages.push(...lastMessages);
    
    const prunedMessages = [...systemMessages, ...keptMessages];
    
    const originalTokens = this.calculateConversationTokens(messages, providerId).total;
    const prunedTokens = this.calculateConversationTokens(prunedMessages, providerId).total;
    
    return {
      prunedMessages,
      summaryTokens: originalTokens - prunedTokens,
      strategy: 'balanced'
    };
  }

  /**
   * Generates a summary of conversation content
   */
  private generateConversationSummary(messages: ChatMessage[]): string {
    if (messages.length === 0) return '';
    
    const userMessages = messages.filter(msg => msg.role === 'user');
    const assistantMessages = messages.filter(msg => msg.role === 'assistant');
    
    const topics = this.extractTopics(userMessages);
    const keyInsights = this.extractKeyInsights(assistantMessages);
    
    return `CONVERSATION SUMMARY:
        
Topics discussed: ${topics.join(', ')}
Key insights: ${keyInsights.join('; ')}
Message count: ${messages.length} exchanges
        `.trim();
  }

  /**
   * Extracts topics from user messages
   */
  private extractTopics(messages: ChatMessage[]): string[] {
    const topicKeywords = [
      'anxiety', 'depression', 'stress', 'relationships', 'work', 'family',
      'therapy', 'mental health', 'sleep', 'mood', 'emotions', 'trauma',
      'grief', 'self-esteem', 'communication', 'boundaries', 'coping'
    ];
    
    const topics: string[] = [];
    const content = messages.map(msg => msg.content.toLowerCase()).join(' ');
    
    topicKeywords.forEach(keyword => {
      if (content.includes(keyword)) {
        topics.push(keyword);
      }
    });
    
    return topics.slice(0, 5); // Limit to 5 topics
  }

  /**
   * Extracts key insights from assistant messages
   */
  private extractKeyInsights(messages: ChatMessage[]): string[] {
    const insights: string[] = [];
    
    messages.forEach(msg => {
      // Look for therapeutic insights, techniques, or recommendations
      const insightPattern = /(?:consider|try|explore|remember|note that|it's important to)/gi;
      const matches = msg.content.match(insightPattern);
      
      if (matches && matches.length > 0) {
        const sentence = msg.content.split('.')[0];
        if (sentence.length > 20 && sentence.length < 100) {
          insights.push(sentence);
        }
      }
    });
    
    return insights.slice(0, 3); // Limit to 3 key insights
  }

  /**
   * Estimates the cost of API usage based on token count
   */
  estimateCost(providerId: string, inputTokens: number, outputTokens: number): {
    estimated: number;
    currency: string;
    breakdown: { input: number; output: number; total: number };
  } {
    const config = this.providerConfigs.get(providerId);
    if (!config) {
      return {
        estimated: 0,
        currency: 'USD',
        breakdown: { input: 0, output: 0, total: 0 }
      };
    }

    // Approximate costs per 1K tokens (these would be updated from actual API pricing)
    const costPer1K: Record<string, { input: number; output: number }> = {
      openai: { input: 0.002, output: 0.006 },
      anthropic: { input: 0.008, output: 0.024 },
      google: { input: 0.001, output: 0.002 },
      groq: { input: 0.000, output: 0.000 }, // Groq is often free
      custom: { input: 0.001, output: 0.003 }
    };

    const costs = costPer1K[config.type] || costPer1K.custom;
    const inputCost = (inputTokens / 1000) * costs.input;
    const outputCost = (outputTokens / 1000) * costs.output;
    const total = inputCost + outputCost;

    return {
      estimated: Math.round(total * 100) / 100, // Round to 2 decimal places
      currency: 'USD',
      breakdown: {
        input: Math.round(inputCost * 100) / 100,
        output: Math.round(outputCost * 100) / 100,
        total
      }
    };
  }

  /**
   * Gets provider token limits
   */
  getTokenLimits(providerId: string): {
    maxTokens: number;
    contextWindow: number;
    recommendedMax: number;
  } | null {
    const config = this.providerConfigs.get(providerId);
    if (!config) return null;

    // Typical context windows for different models
    const contextWindows: Record<string, number> = {
      'gpt-4': 8192,
      'gpt-4-32k': 32768,
      'claude-2': 100000,
      'claude-instant': 100000,
      'gemini-pro': 32768,
      'mixtral-8x7b': 32768,
    };

    const model = config.model.toLowerCase();
    const contextWindow = contextWindows[model] || 4096;
    const recommendedMax = Math.floor(contextWindow * 0.8); // 80% of context window

    return {
      maxTokens: config.maxTokens,
      contextWindow,
      recommendedMax
    };
  }
}

export default TokenManager;
