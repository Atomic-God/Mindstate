import { useState, useCallback, useRef, useEffect } from 'react';
import { ChatMessage, ChatSession, ClinicalFramework } from '@/types';
import { useProvider } from './useProvider';
import { useStorage } from './useStorage';
import { APIService } from '@/services/apiService';
import { PromptService } from '@/services/promptService';
import { TokenManager } from '@/utils/tokenManager';
import { SecurityManager } from '@/utils/security';
import { validateInput } from '@/utils/security';

interface ChatState {
  currentSession: ChatSession | null;
  messages: ChatMessage[];
  isLoading: boolean;
  isTyping: boolean;
  error: string | null;
  tokenUsage: {
    input: number;
    output: number;
    total: number;
  };
  framework: ClinicalFramework;
  contextOptimized: boolean;
}

interface UseChatReturn extends ChatState {
  // Session management
  createSession: (title: string, framework: ClinicalFramework) => Promise<void>;
  loadSession: (sessionId: string) => Promise<boolean>;
  saveSession: () => Promise<boolean>;
  deleteSession: (sessionId: string) => Promise<boolean>;
  exportSession: () => Promise<string | null>;
  
  // Message management
  sendMessage: (content: string, options?: { framework?: ClinicalFramework }) => Promise<boolean>;
  clearMessages: () => void;
  clearError: () => void;
  retryLastMessage: () => Promise<boolean>;
  
  // Framework management
  setFramework: (framework: ClinicalFramework) => void;
  
  // Context management
  optimizeContext: () => void;
  getContextInfo: () => { used: number; available: number; optimizationNeeded: boolean };
  
  // Utilities
  getMessageCount: () => number;
  getEstimatedCost: () => { estimated: number; currency: string };
  canSendMessage: () => boolean;
}

export function useChat(): UseChatReturn {
  const [state, setState] = useState<ChatState>({
    currentSession: null,
    messages: [],
    isLoading: false,
    isTyping: false,
    error: null,
    tokenUsage: { input: 0, output: 0, total: 0 },
    framework: 'integrative',
    contextOptimized: false,
  });

  const {
    providers,
    activeProvider,
    getProviderHealth,
  } = useProvider();

  const {
    currentSession,
    saveMessage,
    getSession,
    createSession: createStorageSession,
    updateSessionMetadata,
  } = useStorage();

  const lastSentMessage = useRef<ChatMessage | null>(null);
  const pendingMessage = useRef<ChatMessage | null>(null);

  // Initialize services
  const securityManager = new SecurityManager({
    level: 'high',
    sessionTimeout: 30,
    autoClear: true,
    encryptedStorage: true,
    secureHeaders: true,
    xssProtection: true,
    cspEnabled: true,
    apiKeyProtection: {
      obfuscation: true,
      rotation: false,
      validation: true,
    },
  });

  const tokenManager = new TokenManager();
  const promptService = new PromptService();
  const apiService = new APIService(securityManager, tokenManager);

  // Add providers to token manager
  useEffect(() => {
    providers.forEach(provider => {
      tokenManager.addProviderConfig(provider);
    });
  }, [providers]);

  // Update state when storage session changes
  useEffect(() => {
    if (currentSession) {
      setState(prev => ({
        ...prev,
        currentSession,
        messages: currentSession.messages,
        framework: currentSession.framework,
      }));
    }
  }, [currentSession]);

  const createSession = useCallback(async (
    title: string,
    framework: ClinicalFramework
  ): Promise<void> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const providerId = activeProvider?.id;
      if (!providerId) {
        throw new Error('No active provider configured');
      }

      const session = await createStorageSession(title, framework, providerId);
      
      setState(prev => ({
        ...prev,
        currentSession: session,
        messages: [],
        framework,
        isLoading: false,
        tokenUsage: { input: 0, output: 0, total: 0 },
        contextOptimized: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to create session',
      }));
    }
  }, [activeProvider, createStorageSession]);

  const loadSession = useCallback(async (sessionId: string): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const session = await getSession(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      setState(prev => ({
        ...prev,
        currentSession: session,
        messages: session.messages,
        framework: session.framework,
        isLoading: false,
        tokenUsage: {
          input: session.messages.reduce((sum, msg) => sum + (msg.tokens || 0), 0),
          output: 0, // Would need to calculate from actual API usage
          total: session.tokenCount,
        },
      }));

      return true;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to load session',
      }));
      return false;
    }
  }, [getSession]);

  const sendMessage = useCallback(async (
    content: string,
    options?: { framework?: ClinicalFramework }
  ): Promise<boolean> => {
    if (!activeProvider) {
      setState(prev => ({
        ...prev,
        error: 'No active provider configured',
      }));
      return false;
    }

    // Validate input
    const validation = validateInput(content);
    if (!validation.isValid) {
      setState(prev => ({
        ...prev,
        error: validation.errors.join(', '),
      }));
      return false;
    }

    // Check provider health
    const health = getProviderHealth(activeProvider.id);
    if (!health.isHealthy) {
      setState(prev => ({
        ...prev,
        error: `Provider ${activeProvider.name} is not healthy. Please check configuration.`,
      }));
      return false;
    }

    setState(prev => ({ ...prev, isLoading: true, isTyping: true, error: null }));

    try {
      // Sanitize content
      const sanitizedContent = securityManager.sanitizeInput(content);

      // Create user message
      const userMessage: ChatMessage = {
        id: `user_${Date.now()}`,
        role: 'user',
        content: sanitizedContent,
        timestamp: new Date(),
        tokens: tokenManager.estimateTokenCount(sanitizedContent, activeProvider.id),
      };

      // Create conversation messages (user message + existing messages)
      const conversationMessages = [...state.messages, userMessage];

      // Apply framework if specified
      const framework = options?.framework || state.framework;
      const systemPrompt = promptService.getSystemPrompt(framework);

      // Prepare messages for API
      const apiMessages: ChatMessage[] = [
        {
          id: `system_${Date.now()}`,
          role: 'system',
          content: systemPrompt,
          timestamp: new Date(),
        },
        ...conversationMessages,
      ];

      // Send to API
      const response = await apiService.sendMessage(activeProvider.id, apiMessages, {
        maxTokens: activeProvider.maxTokens,
        temperature: activeProvider.temperature,
        framework,
      });

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to get response');
      }

      const assistantMessage = response.data!;

      // Update token usage
      const newTokenUsage = {
        input: response.metadata?.tokens.input || 0,
        output: response.metadata?.tokens.output || 0,
        total: response.metadata?.tokens.total || 0,
      };

      // Save messages
      await saveMessage(userMessage);
      await saveMessage(assistantMessage);

      // Update state
      const updatedMessages = [...conversationMessages, assistantMessage];
      setState(prev => ({
        ...prev,
        messages: updatedMessages,
        isLoading: false,
        isTyping: false,
        tokenUsage: newTokenUsage,
      }));

      // Update session metadata if needed
      if (state.currentSession) {
        const crisisIndicators = updatedMessages
          .filter(msg => msg.metadata?.urgency === 'critical' || msg.metadata?.urgency === 'high')
          .map(msg => ({
            type: 'suicide' as const, // Simplified for example
            severity: msg.metadata?.urgency === 'critical' ? 'critical' : 'high',
            detected: true,
            confidence: 0.8,
            timestamp: msg.timestamp,
            messageId: msg.id,
          }));

        if (crisisIndicators.length > 0) {
          await updateSessionMetadata(state.currentSession.id, {
            crisisIndicators: [...(state.currentSession.metadata.crisisIndicators || []), ...crisisIndicators],
          });
        }
      }

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message';
      setState(prev => ({
        ...prev,
        isLoading: false,
        isTyping: false,
        error: errorMessage,
      }));
      return false;
    }
  }, [activeProvider, getProviderHealth, securityManager, tokenManager, promptService, apiService, state.messages, state.framework, state.currentSession, saveMessage, updateSessionMetadata]);

  const retryLastMessage = useCallback(async (): Promise<boolean> => {
    if (!lastSentMessage.current) {
      setState(prev => ({
        ...prev,
        error: 'No previous message to retry',
      }));
      return false;
    }

    const lastMessage = lastSentMessage.current;
    setState(prev => ({ ...prev, error: null }));

    // Resend the last message content
    return await sendMessage(lastMessage.content);
  }, [sendMessage]);

  const clearMessages = useCallback(() => {
    setState(prev => ({
      ...prev,
      messages: [],
      tokenUsage: { input: 0, output: 0, total: 0 },
      contextOptimized: false,
    }));
  }, []);

  const setFramework = useCallback((framework: ClinicalFramework) => {
    setState(prev => ({ ...prev, framework }));
  }, []);

  const optimizeContext = useCallback(() => {
    if (!activeProvider || state.messages.length === 0) return;

    const optimized = tokenManager.smartPrune(
      state.messages,
      activeProvider.id,
      activeProvider.maxTokens * 0.8, // Use 80% of max tokens
      'balanced'
    );

    if (optimized.removedMessages.length > 0) {
      setState(prev => ({
        ...prev,
        messages: optimized.optimizedMessages,
        contextOptimized: true,
      }));
    }
  }, [activeProvider, state.messages, tokenManager]);

  const getContextInfo = useCallback(() => {
    if (!activeProvider) {
      return { used: 0, available: 0, optimizationNeeded: false };
    }

    const totalTokens = state.messages.reduce((sum, msg) => sum + (msg.tokens || 0), 0);
    const available = activeProvider.maxTokens;
    const used = totalTokens;
    const optimizationNeeded = totalTokens > (activeProvider.maxTokens * 0.8);

    return { used, available, optimizationNeeded };
  }, [activeProvider, state.messages]);

  const saveSession = useCallback(async (): Promise<boolean> => {
    if (!state.currentSession) return false;

    try {
      // Update session with current state
      await updateSessionMetadata(state.currentSession.id, {
        userPreferences: {
          lastFramework: state.framework,
          lastProvider: activeProvider?.id,
        },
        progressNotes: [
          `Session updated with ${state.messages.length} messages on ${new Date().toISOString()}`,
        ],
      });

      return true;
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to save session',
      }));
      return false;
    }
  }, [state.currentSession, state.messages.length, state.framework, activeProvider, updateSessionMetadata]);

  const deleteSession = useCallback(async (sessionId: string): Promise<boolean> => {
    try {
      // This would be implemented in the storage hook
      return true;
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to delete session',
      }));
      return false;
    }
  }, []);

  const exportSession = useCallback(async (): Promise<string | null> => {
    if (!state.currentSession) return null;

    try {
      const exportData = {
        session: state.currentSession,
        messages: state.messages,
        framework: state.framework,
        exportDate: new Date().toISOString(),
        version: '1.0',
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to export session',
      }));
      return null;
    }
  }, [state.currentSession, state.messages, state.framework]);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const getMessageCount = useCallback(() => {
    return state.messages.length;
  }, [state.messages]);

  const getEstimatedCost = useCallback(() => {
    if (!activeProvider) return { estimated: 0, currency: 'USD' };

    return tokenManager.estimateCost(
      activeProvider.id,
      state.tokenUsage.input,
      state.tokenUsage.output
    );
  }, [activeProvider, state.tokenUsage, tokenManager]);

  const canSendMessage = useCallback(() => {
    return !!activeProvider && !state.isLoading && !state.isTyping;
  }, [activeProvider, state.isLoading, state.isTyping]);

  return {
    ...state,
    createSession,
    loadSession,
    saveSession,
    deleteSession,
    exportSession,
    sendMessage,
    clearMessages,
    clearError,
    retryLastMessage,
    setFramework,
    optimizeContext,
    getContextInfo,
    getMessageCount,
    getEstimatedCost,
    canSendMessage,
  };
}

export default useChat;
