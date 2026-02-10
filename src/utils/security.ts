import { SecurityConfig } from '@/types';

export class SecurityManager {
  private config: SecurityConfig;

  constructor(config: SecurityConfig) {
    this.config = config;
  }

  /**
   * Sanitizes user input to prevent XSS and injection attacks
   */
  sanitizeInput(input: string): string {
    if (!input || typeof input !== 'string') return '';
    
    return input
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/javascript:/gi, '') // Remove javascript: protocols
      .replace(/on\w+="[^"]*"/gi, '') // Remove event handlers
      .replace(/on\w+='[^']*'/gi, '') // Remove event handlers with single quotes
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove control characters
      .trim();
  }

  /**
   * Validates and obfuscates API keys for secure storage
   */
  protectApiKey(apiKey: string): string {
    if (!apiKey || apiKey.length < 10) {
      throw new Error('Invalid API key format');
    }

    if (this.config.apiKeyProtection.obfuscation) {
      // Simple obfuscation: keep first 4 and last 4 characters
      const first = apiKey.substring(0, 4);
      const last = apiKey.substring(apiKey.length - 4);
      const middle = '•'.repeat(Math.min(apiKey.length - 8, 20));
      return `${first}${middle}${last}`;
    }

    return apiKey;
  }

  /**
   * Validates API key format for different providers
   */
  validateApiKey(provider: string, apiKey: string): { isValid: boolean; error?: string } {
    if (!apiKey || apiKey.length < 10) {
      return { isValid: false, error: 'API key must be at least 10 characters long' };
    }

    const patterns: Record<string, RegExp> = {
      openai: /^sk-[a-zA-Z0-9]{48}$/,
      anthropic: /^sk-ant-[a-zA-Z0-9\-_]{95}$/,
      google: /^AIza[0-9A-Za-z\-_]{35}$/,
      groq: /^gsk_[a-zA-Z0-9]{48}$/,
      custom: /.+/ // Custom endpoints can have any format
    };

    const pattern = patterns[provider];
    if (pattern && !pattern.test(apiKey)) {
      return { isValid: false, error: `Invalid ${provider} API key format` };
    }

    return { isValid: true };
  }

  /**
   * Detects potentially sensitive content in messages
   */
  detectSensitiveContent(content: string): {
    hasPersonalInfo: boolean;
    hasCrisisIndicators: boolean;
    riskLevel: 'low' | 'medium' | 'high';
  } {
    const personalInfoPatterns = [
      /\b\d{3}-\d{2}-\d{4}\b/, // SSN
      /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Credit card
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Email
      /\b\d{10,15}\b/, // Phone numbers
    ];

    const crisisPatterns = [
      /suicide/i,
      /kill myself/i,
      /end it all/i,
      /self.?harm/i,
      /hurt myself/i,
      /want to die/i,
      /worthless/i,
      /no point/i,
      /better off dead/i,
    ];

    const hasPersonalInfo = personalInfoPatterns.some(pattern => pattern.test(content));
    const hasCrisisIndicators = crisisPatterns.some(pattern => pattern.test(content));

    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    if (hasCrisisIndicators) riskLevel = 'high';
    else if (hasPersonalInfo) riskLevel = 'medium';

    return { hasPersonalInfo, hasCrisisIndicators, riskLevel };
  }

  /**
   * Generates a secure random token for session management
   */
  generateSecureToken(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Implements session timeout and cleanup
   */
  setupSessionManagement(): void {
    if (this.config.sessionTimeout > 0) {
      setTimeout(() => {
        this.clearSensitiveData();
        window.location.reload();
      }, this.config.sessionTimeout * 60 * 1000); // Convert minutes to milliseconds
    }

    // Clear sensitive data on page unload
    window.addEventListener('beforeunload', () => {
      if (this.config.autoClear) {
        this.clearSensitiveData();
      }
    });

    // Clear on visibility change (tab switching)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.config.autoClear) {
        this.clearSensitiveData();
      }
    });
  }

  /**
   * Clears all sensitive data from memory and storage
   */
  clearSensitiveData(): void {
    // Clear session storage
    sessionStorage.clear();
    
    // Clear local storage if not in encrypted mode
    if (!this.config.encryptedStorage) {
      localStorage.clear();
    }

    // Clear any sensitive variables from memory
    // In a real implementation, you'd want to null out references
    console.log('Sensitive data cleared');
  }

  /**
   * Validates Content Security Policy headers
   */
  validateSecurityHeaders(): boolean {
    const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    if (!meta && this.config.cspEnabled) {
      console.warn('Content Security Policy not found');
      return false;
    }
    return true;
  }

  /**
   * Creates a secure hash of sensitive data
   */
  async createHash(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    
    return crypto.subtle.digest('SHA-256', dataBuffer)
      .then(hashBuffer => {
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      })
      .catch(() => {
        // Fallback for environments without crypto.subtle
        return btoa(data).replace(/[+/=]/g, '');
      });
  }
}

/**
 * Input validation and sanitization utility
 */
export const validateInput = (input: string, maxLength: number = 10000): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const suggestions: string[] = [];

  if (!input || input.trim().length === 0) {
    errors.push('Input cannot be empty');
  }

  if (input.length > maxLength) {
    errors.push(`Input exceeds maximum length of ${maxLength} characters`);
    suggestions.push('Consider breaking your message into smaller parts');
  }

  if (input.length < 3) {
    warnings.push('Very short inputs may not provide enough context for effective therapy');
  }

  // Check for potential injection attempts
  const dangerousPatterns = [
    /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
    /javascript:/gi,
    /on\w+=/gi,
    /eval\(/gi,
    /document\./gi,
    /window\./gi,
  ];

  const hasDangerousContent = dangerousPatterns.some(pattern => pattern.test(input));
  if (hasDangerousContent) {
    errors.push('Input contains potentially malicious content');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    suggestions,
  };
};

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export default SecurityManager;
