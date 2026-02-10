import { ChatSession, StorageConfig, ChatMessage } from '@/types';
import { SecureStorage } from '@/utils/encryption';
import { v4 as uuidv4 } from 'uuid';

export class StorageService {
  private secureStorage?: SecureStorage;
  private config: StorageConfig;
  private currentSession?: ChatSession;
  private isInitialized = false;

  constructor(config: StorageConfig) {
    this.config = config;
  }

  /**
   * Initializes the storage service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    if (this.config.encrypted && this.config.mode === 'encrypted') {
      this.secureStorage = new SecureStorage(this.config);
    }

    if (this.config.autoCleanup.enabled) {
      this.setupAutoCleanup();
    }

    this.isInitialized = true;
  }

  /**
   * Sets the encryption key for encrypted storage
   */
  setEncryptionKey(key: string): void {
    if (this.secureStorage) {
      this.secureStorage.setEncryptionKey(key);
    }
  }

  /**
   * Creates a new chat session
   */
  async createSession(
    title: string,
    framework: string,
    providerId: string
  ): Promise<ChatSession> {
    const session: ChatSession = {
      id: uuidv4(),
      title,
      messages: [],
      framework: framework as any,
      providerId,
      createdAt: new Date(),
      updatedAt: new Date(),
      tokenCount: 0,
      contextWindow: {
        used: 0,
        available: 4000,
        isOptimized: false
      },
      metadata: {
        userPreferences: {},
        sessionGoals: [],
        progressNotes: [],
        crisisIndicators: []
      }
    };

    if (this.config.mode === 'zero-trace') {
      // Store only in memory
      this.currentSession = session;
    } else if (this.config.mode === 'encrypted' && this.secureStorage) {
      // Store encrypted in localStorage
      const key = `session_${session.id}`;
      this.secureStorage.setItem(key, session);
    } else if (this.config.mode === 'disabled') {
      // No storage
      this.currentSession = session;
    }

    return session;
  }

  /**
   * Saves a message to the current session
   */
  async saveMessage(message: ChatMessage): Promise<void> {
    if (!this.currentSession) {
      throw new Error('No active session');
    }

    this.currentSession.messages.push(message);
    this.currentSession.updatedAt = new Date();
    this.currentSession.tokenCount += message.tokens || 0;

    if (this.config.mode === 'encrypted' && this.secureStorage) {
      const key = `session_${this.currentSession.id}`;
      this.secureStorage.setItem(key, this.currentSession);
    }
  }

  /**
   * Gets the current session
   */
  getCurrentSession(): ChatSession | null {
    return this.currentSession || null;
  }

  /**
   * Gets all stored sessions
   */
  async getAllSessions(): Promise<ChatSession[]> {
    if (this.config.mode === 'zero-trace') {
      return this.currentSession ? [this.currentSession] : [];
    }

    if (this.secureStorage) {
      const keys = this.secureStorage.getKeys('session_');
      const sessions: ChatSession[] = [];

      for (const key of keys) {
        const session = this.secureStorage.getItem(key);
        if (session) {
          sessions.push(session);
        }
      }

      // Sort by updated date (newest first)
      return sessions.sort((a, b) => 
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }

    return [];
  }

  /**
   * Gets a specific session by ID
   */
  async getSession(sessionId: string): Promise<ChatSession | null> {
    if (this.config.mode === 'zero-trace') {
      return this.currentSession?.id === sessionId ? this.currentSession : null;
    }

    if (this.secureStorage) {
      const key = `session_${sessionId}`;
      return this.secureStorage.getItem(key);
    }

    return null;
  }

  /**
   * Loads a session as current session
   */
  async loadSession(sessionId: string): Promise<boolean> {
    const session = await this.getSession(sessionId);
    if (session) {
      this.currentSession = session;
      return true;
    }
    return false;
  }

  /**
   * Updates session metadata
   */
  async updateSessionMetadata(
    sessionId: string,
    metadata: Partial<ChatSession['metadata']>
  ): Promise<boolean> {
    const session = await this.getSession(sessionId);
    if (!session) return false;

    session.metadata = { ...session.metadata, ...metadata };
    session.updatedAt = new Date();

    if (this.config.mode === 'encrypted' && this.secureStorage) {
      const key = `session_${sessionId}`;
      return this.secureStorage.setItem(key, session);
    }

    if (this.currentSession?.id === sessionId) {
      this.currentSession = session;
    }

    return true;
  }

  /**
   * Deletes a session
   */
  async deleteSession(sessionId: string): Promise<boolean> {
    if (this.config.mode === 'zero-trace') {
      if (this.currentSession?.id === sessionId) {
        this.currentSession = undefined;
      }
      return true;
    }

    if (this.secureStorage) {
      const key = `session_${sessionId}`;
      this.secureStorage.removeItem(key);
      
      if (this.currentSession?.id === sessionId) {
        this.currentSession = undefined;
      }
      
      return true;
    }

    return false;
  }

  /**
   * Exports session data
   */
  async exportSession(sessionId: string): Promise<string | null> {
    const session = await this.getSession(sessionId);
    if (!session) return null;

    const exportData = {
      session,
      exportedAt: new Date(),
      version: '1.0',
      app: 'MindState AGI'
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Imports session data
   */
  async importSession(importData: string): Promise<ChatSession | null> {
    try {
      const parsed = JSON.parse(importData);
      if (!parsed.session) throw new Error('Invalid export format');

      const session: ChatSession = parsed.session;
      
      // Ensure proper ID generation if not present
      if (!session.id) {
        session.id = uuidv4();
      }

      // Set current timestamp
      session.updatedAt = new Date();

      if (this.config.mode === 'encrypted' && this.secureStorage) {
        const key = `session_${session.id}`;
        this.secureStorage.setItem(key, session);
      }

      return session;
    } catch (error) {
      console.error('Failed to import session:', error);
      return null;
    }
  }

  /**
   * Gets storage usage statistics
   */
  async getStorageStats(): Promise<{
    totalSessions: number;
    totalMessages: number;
    totalTokens: number;
    storageUsed: number;
    storageMode: string;
  }> {
    const sessions = await this.getAllSessions();
    
    const totalSessions = sessions.length;
    const totalMessages = sessions.reduce((sum, s) => sum + s.messages.length, 0);
    const totalTokens = sessions.reduce((sum, s) => sum + s.tokenCount, 0);
    
    // Calculate approximate storage used
    let storageUsed = 0;
    if (this.secureStorage) {
      const data = JSON.stringify(sessions);
      storageUsed = new Blob([data]).size;
    }

    return {
      totalSessions,
      totalMessages,
      totalTokens,
      storageUsed,
      storageMode: this.config.mode
    };
  }

  /**
   * Clears all stored data
   */
  async clearAllData(): Promise<boolean> {
    try {
      if (this.secureStorage) {
        this.secureStorage.clear();
      } else {
        // For non-encrypted storage modes
        sessionStorage.clear();
        localStorage.clear();
      }
      
      this.currentSession = undefined;
      return true;
    } catch (error) {
      console.error('Failed to clear data:', error);
      return false;
    }
  }

  /**
   * Sets up automatic cleanup based on configuration
   */
  private setupAutoCleanup(): void {
    if (!this.config.autoCleanup.enabled) return;

    const interval = this.config.autoCleanup.intervalDays * 24 * 60 * 60 * 1000; // Convert to milliseconds
    
    setTimeout(() => {
      this.performAutoCleanup();
      // Set up recurring cleanup
      setInterval(() => {
        this.performAutoCleanup();
      }, interval);
    }, interval);
  }

  /**
   * Performs automatic cleanup of old sessions
   */
  private async performAutoCleanup(): Promise<void> {
    if (this.config.mode === 'zero-trace') return; // No cleanup needed for zero-trace

    try {
      const sessions = await this.getAllSessions();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.config.autoCleanup.intervalDays);

      for (const session of sessions) {
        // Check if session should be preserved
        if (this.config.autoCleanup.preserveCrisisData && 
            session.metadata.crisisIndicators.length > 0) {
          continue; // Preserve sessions with crisis indicators
        }

        if (new Date(session.updatedAt) < cutoffDate) {
          await this.deleteSession(session.id);
        }
      }

      console.log('Auto cleanup completed');
    } catch (error) {
      console.error('Auto cleanup failed:', error);
    }
  }

  /**
   * Searches sessions by content
   */
  async searchSessions(query: string): Promise<ChatSession[]> {
    const sessions = await this.getAllSessions();
    const searchTerm = query.toLowerCase();

    return sessions.filter(session => {
      // Search in title
      if (session.title.toLowerCase().includes(searchTerm)) return true;
      
      // Search in messages
      return session.messages.some(message => 
        message.content.toLowerCase().includes(searchTerm)
      );
    });
  }

  /**
   *(message => 
        Gets recent sessions for quick access
   */
  async getRecentSessions(limit: number = 5): Promise<ChatSession[]> {
    const sessions = await this.getAllSessions();
    return sessions
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, limit);
  }

  /**
   * Validates storage integrity
   */
  async validateStorage(): Promise<{
    isValid: boolean;
    issues: string[];
    stats: any;
  }> {
    const issues: string[] = [];
    
    try {
      // Check if we can read/write
      const testData = { test: Date.now() };
      
      if (this.secureStorage) {
        this.secureStorage.setItem('test_write', testData);
        const readData = this.secureStorage.getItem('test_write');
        this.secureStorage.removeItem('test_write');
        
        if (!readData) {
          issues.push('Cannot read/write encrypted storage');
        }
      } else {
        localStorage.setItem('test_write', JSON.stringify(testData));
        const readData = localStorage.getItem('test_write');
        localStorage.removeItem('test_write');
        
        if (!readData) {
          issues.push('Cannot read/write local storage');
        }
      }

      // Check session count limits
      const sessions = await this.getAllSessions();
      if (sessions.length > this.config.maxSessions) {
        issues.push(`Session count (${sessions.length}) exceeds maximum (${this.config.maxSessions})`);
      }

      const stats = await this.getStorageStats();
      
      return {
        isValid: issues.length === 0,
        issues,
        stats
      };
    } catch (error) {
      issues.push('Storage validation failed: ' + (error as Error).message);
      return {
        isValid: false,
        issues,
        stats: null
      };
    }
  }
}

export default StorageService;
