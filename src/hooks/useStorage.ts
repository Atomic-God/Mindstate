import { useState, useEffect, useCallback } from 'react';
import { ChatSession, StorageConfig } from '@/types';
import { StorageService } from '@/services/storageService';

interface StorageState {
  currentSession: ChatSession | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  stats: {
    totalSessions: number;
    totalMessages: number;
    totalTokens: number;
    storageUsed: number;
    storageMode: string;
  } | null;
}

interface UseStorageReturn extends StorageState {
  // Initialization
  initialize: () => Promise<void>;
  setEncryptionKey: (key: string) => void;
  
  // Session management
  createSession: (title: string, framework: string, providerId: string) => Promise<ChatSession>;
  loadSession: (sessionId: string) => Promise<boolean>;
  saveMessage: (message: any) => Promise<void>;
  getAllSessions: () => Promise<ChatSession[]>;
  getSession: (sessionId: string) => Promise<ChatSession | null>;
  deleteSession: (sessionId: string) => Promise<boolean>;
  updateSessionMetadata: (sessionId: string, metadata: any) => Promise<boolean>;
  
  // Storage operations
  exportSession: (sessionId: string) => Promise<string | null>;
  importSession: (data: string) => Promise<ChatSession | null>;
  searchSessions: (query: string) => Promise<ChatSession[]>;
  getRecentSessions: (limit?: number) => Promise<ChatSession[]>;
  
  // Utilities
  clearAllData: () => Promise<boolean>;
  validateStorage: () => Promise<{ isValid: boolean; issues: string[]; stats: any }>;
  clearError: () => void;
}

const DEFAULT_STORAGE_CONFIG: StorageConfig = {
  mode: 'zero-trace', // Default to zero-trace for privacy
  encrypted: false,
  maxSessions: 100,
  autoCleanup: {
    enabled: true,
    intervalDays: 30,
    preserveCrisisData: true,
  },
  encryption: {
    algorithm: 'AES-256-CBC',
    keyDerivation: 'PBKDF2',
    iterations: 10000,
  },
};

export function useStorage(): UseStorageReturn {
  const [state, setState] = useState<StorageState>({
    currentSession: null,
    isInitialized: false,
    isLoading: false,
    error: null,
    stats: null,
  });

  const [storageService, setStorageService] = useState<StorageService | null>(null);

  // Initialize storage service
  useEffect(() => {
    const service = new StorageService(DEFAULT_STORAGE_CONFIG);
    setStorageService(service);
  }, []);

  const initialize = useCallback(async () => {
    if (!storageService || state.isInitialized) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      await storageService.initialize();
      
      setState(prev => ({
        ...prev,
        isInitialized: true,
        isLoading: false,
      }));

      // Load initial stats
      const stats = await storageService.getStorageStats();
      setState(prev => ({
        ...prev,
        stats,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to initialize storage',
      }));
    }
  }, [storageService, state.isInitialized]);

  const setEncryptionKey = useCallback((key: string) => {
    if (storageService) {
      storageService.setEncryptionKey(key);
    }
  }, [storageService]);

  const createSession = useCallback(async (
    title: string,
    framework: string,
    providerId: string
  ): Promise<ChatSession> => {
    if (!storageService) {
      throw new Error('Storage service not initialized');
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const session = await storageService.createSession(title, framework, providerId);
      
      setState(prev => ({
        ...prev,
        currentSession: session,
        isLoading: false,
      }));

      return session;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to create session',
      }));
      throw error;
    }
  }, [storageService]);

  const loadSession = useCallback(async (sessionId: string): Promise<boolean> => {
    if (!storageService) return false;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const success = await storageService.loadSession(sessionId);
      
      if (success) {
        const session = await storageService.getSession(sessionId);
        setState(prev => ({
          ...prev,
          currentSession: session,
          isLoading: false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Failed to load session',
        }));
      }

      return success;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to load session',
      }));
      return false;
    }
  }, [storageService]);

  const saveMessage = useCallback(async (message: any): Promise<void> => {
    if (!storageService) {
      throw new Error('Storage service not initialized');
    }

    try {
      await storageService.saveMessage(message);
      
      // Update current session if it matches
      const currentSession = storageService.getCurrentSession();
      if (currentSession) {
        setState(prev => ({
          ...prev,
          currentSession,
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to save message',
      }));
      throw error;
    }
  }, [storageService]);

  const getAllSessions = useCallback(async (): Promise<ChatSession[]> => {
    if (!storageService) return [];

    try {
      const sessions = await storageService.getAllSessions();
      return sessions;
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to get sessions',
      }));
      return [];
    }
  }, [storageService]);

  const getSession = useCallback(async (sessionId: string): Promise<ChatSession | null> => {
    if (!storageService) return null;

    try {
      return await storageService.getSession(sessionId);
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to get session',
      }));
      return null;
    }
  }, [storageService]);

  const deleteSession = useCallback(async (sessionId: string): Promise<boolean> => {
    if (!storageService) return false;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const success = await storageService.deleteSession(sessionId);
      
      // Clear current session if it was deleted
      if (state.currentSession?.id === sessionId) {
        setState(prev => ({
          ...prev,
          currentSession: null,
          isLoading: false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
        }));
      }

      return success;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to delete session',
      }));
      return false;
    }
  }, [storageService, state.currentSession]);

  const updateSessionMetadata = useCallback(async (
    sessionId: string,
    metadata: any
  ): Promise<boolean> => {
    if (!storageService) return false;

    try {
      const success = await storageService.updateSessionMetadata(sessionId, metadata);
      
      // Update current session if it matches
      if (state.currentSession?.id === sessionId && success) {
        const updatedSession = await storageService.getSession(sessionId);
        setState(prev => ({
          ...prev,
          currentSession: updatedSession,
        }));
      }

      return success;
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to update session metadata',
      }));
      return false;
    }
  }, [storageService, state.currentSession]);

  const exportSession = useCallback(async (sessionId: string): Promise<string | null> => {
    if (!storageService) return null;

    try {
      return await storageService.exportSession(sessionId);
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to export session',
      }));
      return null;
    }
  }, [storageService]);

  const importSession = useCallback(async (data: string): Promise<ChatSession | null> => {
    if (!storageService) return null;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const session = await storageService.importSession(data);
      
      setState(prev => ({
        ...prev,
        isLoading: false,
      }));

      return session;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to import session',
      }));
      return null;
    }
  }, [storageService]);

  const searchSessions = useCallback(async (query: string): Promise<ChatSession[]> => {
    if (!storageService) return [];

    try {
      return await storageService.searchSessions(query);
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to search sessions',
      }));
      return [];
    }
  }, [storageService]);

  const getRecentSessions = useCallback(async (limit: number = 5): Promise<ChatSession[]> => {
    if (!storageService) return [];

    try {
      return await storageService.getRecentSessions(limit);
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to get recent sessions',
      }));
      return [];
    }
  }, [storageService]);

  const clearAllData = useCallback(async (): Promise<boolean> => {
    if (!storageService) return false;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const success = await storageService.clearAllData();
      
      setState(prev => ({
        ...prev,
        currentSession: null,
        isLoading: false,
        stats: {
          totalSessions: 0,
          totalMessages: 0,
          totalTokens: 0,
          storageUsed: 0,
          storageMode: DEFAULT_STORAGE_CONFIG.mode,
        },
      }));

      return success;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to clear data',
      }));
      return false;
    }
  }, [storageService]);

  const validateStorage = useCallback(async () => {
    if (!storageService) {
      return {
        isValid: false,
        issues: ['Storage service not initialized'],
        stats: null,
      };
    }

    try {
      const validation = await storageService.validateStorage();
      
      setState(prev => ({
        ...prev,
        stats: validation.stats,
      }));

      return validation;
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to validate storage',
      }));
      return {
        isValid: false,
        issues: [error instanceof Error ? error.message : 'Validation failed'],
        stats: null,
      };
    }
  }, [storageService]);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Initialize storage when service becomes available
  useEffect(() => {
    if (storageService && !state.isInitialized) {
      initialize();
    }
  }, [storageService, state.isInitialized, initialize]);

  return {
    ...state,
    initialize,
    setEncryptionKey,
    createSession,
    loadSession,
    saveMessage,
    getAllSessions,
    getSession,
    deleteSession,
    updateSessionMetadata,
    exportSession,
    importSession,
    searchSessions,
    getRecentSessions,
    clearAllData,
    validateStorage,
    clearError,
  };
}

export default useStorage;
