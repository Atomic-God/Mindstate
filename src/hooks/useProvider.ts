import { useState, useEffect, useCallback } from 'react';
import { AIProviderConfig } from '@/types';
import { APIService } from '@/services/apiService';
import { SecurityManager } from '@/utils/security';
import { TokenManager } from '@/utils/tokenManager';

interface ProviderState {
  providers: AIProviderConfig[];
  activeProvider: AIProviderConfig | null;
  isLoading: boolean;
  error: string | null;
}

interface UseProviderReturn extends ProviderState {
  addProvider: (config: Omit<AIProviderConfig, 'id' | 'lastUsed' | 'connectionTest'>) => Promise<boolean>;
  removeProvider: (providerId: string) => void;
  setActiveProvider: (providerId: string) => void;
  testConnection: (providerId: string) => Promise<{ success: boolean; message: string; responseTime: number }>;
  getProvider: (providerId: string) => AIProviderConfig | null;
  getProviderHealth: (providerId: string) => { isHealthy: boolean; lastCheck: Date | null; errorRate: number; averageResponseTime: number };
  validateApiKey: (provider: string, apiKey: string) => { isValid: boolean; error?: string };
  updateProvider: (providerId: string, updates: Partial<AIProviderConfig>) => void;
  clearError: () => void;
}

const DEFAULT_PROVIDER_CONFIGS = [
  {
    type: 'openai' as const,
    name: 'OpenAI GPT-4',
    model: 'gpt-4',
    maxTokens: 4000,
    temperature: 0.7,
  },
  {
    type: 'anthropic' as const,
    name: 'Anthropic Claude',
    model: 'claude-2',
    maxTokens: 4000,
    temperature: 0.7,
  },
  {
    type: 'google' as const,
    name: 'Google Gemini',
    model: 'gemini-pro',
    maxTokens: 4000,
    temperature: 0.7,
  },
  {
    type: 'groq' as const,
    name: 'Groq',
    model: 'mixtral-8x7b-32768',
    maxTokens: 4000,
    temperature: 0.7,
  },
];

export function useProvider(): UseProviderReturn {
  const [state, setState] = useState<ProviderState>({
    providers: [],
    activeProvider: null,
    isLoading: false,
    error: null,
  });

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
  const apiService = new APIService(securityManager, tokenManager);

  // Load providers from storage on mount
  useEffect(() => {
    loadProvidersFromStorage();
  }, []);

  const loadProvidersFromStorage = useCallback(() => {
    try {
      const stored = sessionStorage.getItem('mindstate_providers');
      if (stored) {
        const providers: AIProviderConfig[] = JSON.parse(stored);
        providers.forEach(provider => {
          apiService.addProvider(provider);
          tokenManager.addProviderConfig(provider);
        });
        setState(prev => ({
          ...prev,
          providers: providers,
          activeProvider: providers.find(p => p.isActive) || null,
        }));
      }
    } catch (error) {
      console.error('Failed to load providers from storage:', error);
      setState(prev => ({
        ...prev,
        error: 'Failed to load provider configurations',
      }));
    }
  }, []);

  const saveProvidersToStorage = useCallback((providers: AIProviderConfig[]) => {
    try {
      // Store only non-sensitive provider data
      const sanitizedProviders = providers.map(provider => ({
        ...provider,
        apiKey: provider.apiKey ? securityManager.protectApiKey(provider.apiKey) : '',
      }));
      sessionStorage.setItem('mindstate_providers', JSON.stringify(sanitizedProviders));
    } catch (error) {
      console.error('Failed to save providers to storage:', error);
    }
  }, [securityManager]);

  const addProvider = useCallback(async (
    config: Omit<AIProviderConfig, 'id' | 'lastUsed' | 'connectionTest'>
  ): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Validate API key
      const validation = securityManager.validateApiKey(config.type, config.apiKey);
      if (!validation.isValid) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: validation.error || 'Invalid API key',
        }));
        return false;
      }

      // Create new provider with generated ID
      const newProvider: AIProviderConfig = {
        ...config,
        id: `provider_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        isActive: state.providers.length === 0, // First provider becomes active
        lastUsed: undefined,
        connectionTest: {
          status: 'pending',
          timestamp: new Date(),
        },
      };

      // Add to service
      apiService.addProvider(newProvider);
      tokenManager.addProviderConfig(newProvider);

      // Update state
      const updatedProviders = [...state.providers, newProvider];
      setState(prev => ({
        ...prev,
        providers: updatedProviders,
        activeProvider: newProvider.isActive ? newProvider : prev.activeProvider,
        isLoading: false,
      }));

      // Save to storage
      saveProvidersToStorage(updatedProviders);

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to add provider';
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
      return false;
    }
  }, [state.providers, securityManager, tokenManager, saveProvidersToStorage]);

  const removeProvider = useCallback((providerId: string) => {
    const updatedProviders = state.providers.filter(p => p.id !== providerId);
    
    // If removing the active provider, activate the first available
    const newActiveProvider = state.activeProvider?.id === providerId
      ? updatedProviders.find(p => p.isActive) || updatedProviders[0] || null
      : state.activeProvider;

    setState(prev => ({
      ...prev,
      providers: updatedProviders,
      activeProvider: newActiveProvider,
    }));

    // Update services
    apiService.removeProvider(providerId);

    // Save to storage
    saveProvidersToStorage(updatedProviders);
  }, [state.providers, state.activeProvider, apiService, saveProvidersToStorage]);

  const setActiveProvider = useCallback((providerId: string) => {
    const provider = state.providers.find(p => p.id === providerId);
    if (!provider) return;

    // Deactivate all providers
    const updatedProviders = state.providers.map(p => ({
      ...p,
      isActive: p.id === providerId,
    }));

    setState(prev => ({
      ...prev,
      providers: updatedProviders,
      activeProvider: provider,
    }));

    // Save to storage
    saveProvidersToStorage(updatedProviders);
  }, [state.providers, saveProvidersToStorage]);

  const testConnection = useCallback(async (providerId: string) => {
    const result = await apiService.testConnection(providerId);
    
    // Update provider state with test result
    const updatedProviders = state.providers.map(p => 
      p.id === providerId 
        ? { ...p, connectionTest: result.success ? { status: 'success', message: result.message, timestamp: new Date() } : { status: 'failed', message: result.message, timestamp: new Date() } }
        : p
    );

    setState(prev => ({
      ...prev,
      providers: updatedProviders,
    }));

    // Save to storage
    saveProvidersToStorage(updatedProviders);

    return result;
  }, [state.providers, apiService, saveProvidersToStorage]);

  const getProvider = useCallback((providerId: string) => {
    return state.providers.find(p => p.id === providerId) || null;
  }, [state.providers]);

  const getProviderHealth = useCallback((providerId: string) => {
    return apiService.getProviderHealth(providerId);
  }, [apiService]);

  const validateApiKey = useCallback((provider: string, apiKey: string) => {
    return securityManager.validateApiKey(provider, apiKey);
  }, [securityManager]);

  const updateProvider = useCallback((providerId: string, updates: Partial<AIProviderConfig>) => {
    const updatedProviders = state.providers.map(p =>
      p.id === providerId ? { ...p, ...updates } : p
    );

    setState(prev => ({
      ...prev,
      providers: updatedProviders,
      activeProvider: prev.activeProvider?.id === providerId 
        ? { ...prev.activeProvider, ...updates }
        : prev.activeProvider,
    }));

    // Update service
    const updatedProvider = updatedProviders.find(p => p.id === providerId);
    if (updatedProvider) {
      apiService.addProvider(updatedProvider);
      tokenManager.addProviderConfig(updatedProvider);
    }

    // Save to storage
    saveProvidersToStorage(updatedProviders);
  }, [state.providers, state.activeProvider, apiService, tokenManager, saveProvidersToStorage]);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    addProvider,
    removeProvider,
    setActiveProvider,
    testConnection,
    getProvider,
    getProviderHealth,
    validateApiKey,
    updateProvider,
    clearError,
  };
}

export default useProvider;
