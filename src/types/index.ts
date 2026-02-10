export type AIProvider = 
  | 'openai' 
  | 'anthropic' 
  | 'google' 
  | 'groq' 
  | 'custom';

export type ClinicalFramework = 
  | 'jungian' 
  | 'cbt' 
  | 'crisis' 
  | 'integrative';

export type StorageMode = 
  | 'zero-trace' 
  | 'encrypted' 
  | 'disabled';

export type SecurityLevel = 
  | 'standard' 
  | 'high' 
  | 'maximum';

export interface AIProviderConfig {
  id: string;
  name: string;
  type: AIProvider;
  apiKey: string;
  baseUrl?: string;
  model: string;
  maxTokens: number;
  temperature: number;
  isActive: boolean;
  lastUsed?: Date;
  connectionTest?: {
    status: 'pending' | 'success' | 'failed';
    message?: string;
    timestamp?: Date;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  tokens?: number;
  model?: string;
  framework?: ClinicalFramework;
  metadata?: {
    providerId?: string;
    sentiment?: 'positive' | 'neutral' | 'negative';
    urgency?: 'low' | 'medium' | 'high' | 'critical';
    topics?: string[];
  };
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  framework: ClinicalFramework;
  providerId: string;
  createdAt: Date;
  updatedAt: Date;
  tokenCount: number;
  contextWindow: {
    used: number;
    available: number;
    isOptimized: boolean;
  };
  metadata: {
    userPreferences: Record<string, any>;
    sessionGoals: string[];
    progressNotes: string[];
    crisisIndicators: CrisisIndicator[];
  };
}

export interface CrisisIndicator {
  type: 'suicide' | 'self-harm' | 'violence' | 'substance-abuse' | 'psychosis';
  severity: 'low' | 'medium' | 'high' | 'critical';
  detected: boolean;
  confidence: number;
  timestamp: Date;
  messageId: string;
}

export interface ClinicalPromptConfig {
  framework: ClinicalFramework;
  systemPrompt: string;
  maxContextTokens: number;
  tokenPruningThreshold: number;
  crisisIntervention: {
    enabled: boolean;
    keywords: string[];
    escalationThreshold: number;
  };
  personalization: {
    therapeuticGoals: string[];
    communicationStyle: 'directive' | 'non-directive' | 'collaborative';
    culturalConsiderations: string[];
  };
}

export interface SecurityConfig {
  level: SecurityLevel;
  sessionTimeout: number;
  autoClear: boolean;
  encryptedStorage: boolean;
  secureHeaders: boolean;
  xssProtection: boolean;
  cspEnabled: boolean;
  apiKeyProtection: {
    obfuscation: boolean;
    rotation: boolean;
    validation: boolean;
  };
}

export interface StorageConfig {
  mode: StorageMode;
  encrypted: boolean;
  maxSessions: number;
  autoCleanup: {
    enabled: boolean;
    intervalDays: number;
    preserveCrisisData: boolean;
  };
  encryption: {
    algorithm: string;
    keyDerivation: string;
    iterations: number;
  };
}

export interface PerformanceMetrics {
  sessionId: string;
  startTime: Date;
  endTime?: Date;
  tokenUsage: {
    input: number;
    output: number;
    total: number;
    cost: number;
  };
  responseTime: {
    average: number;
    min: number;
    max: number;
  };
  providerPerformance: Record<string, {
    requests: number;
    averageResponseTime: number;
    errorRate: number;
    lastRequest?: Date;
  }>;
}

export interface AdConfig {
  enabled: boolean;
  position: 'top' | 'bottom' | 'sidebar';
  format: 'banner' | 'sponsored' | 'native';
  frequency: number;
  respectPrivacy: boolean;
  therapeuticFriendly: boolean;
}

export interface AppConfig {
  version: string;
  environment: 'development' | 'staging' | 'production';
  security: SecurityConfig;
  storage: StorageConfig;
  performance: {
    enableCaching: boolean;
    chunkSize: number;
    maxConcurrentRequests: number;
    requestTimeout: number;
  };
  ads: AdConfig;
  therapeutic: {
    disclaimerRequired: boolean;
    crisisResources: CrisisResource[];
    sessionLimits: {
      maxMessages: number;
      maxTokens: number;
      maxDuration: number;
    };
  };
}

export interface CrisisResource {
  type: 'hotline' | 'chat' | 'text' | 'emergency';
  name: string;
  number?: string;
  url?: string;
  description: string;
  available: '24/7' | 'business-hours' | 'on-call';
  region: string;
  languages: string[];
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    timestamp: Date;
    provider: string;
    model: string;
    tokens: {
      input: number;
      output: number;
      total: number;
    };
    responseTime: number;
  };
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}
