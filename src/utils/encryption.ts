import CryptoJS from 'crypto-js';
import { StorageConfig } from '@/types';

export class EncryptionManager {
  private config: StorageConfig;

  constructor(config: StorageConfig) {
    this.config = config;
  }

  /**
   * Generates a strong encryption key from user-provided passphrase
   */
  generateKey(passphrase: string, salt?: string): string {
    const finalSalt = salt || this.generateSalt();
    
    try {
      const key = CryptoJS.PBKDF2(passphrase, finalSalt, {
        keySize: 256 / 32,
        iterations: this.config.encryption.iterations || 10000,
        hasher: CryptoJS.algo.SHA256
      });
      
      return key.toString();
    } catch (error) {
      throw new Error('Failed to generate encryption key');
    }
  }

  /**
   * Encrypts sensitive data using AES-256-CBC
   */
  encrypt(data: any, key: string): string {
    try {
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      const encrypted = CryptoJS.AES.encrypt(dataString, key, {
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      });
      
      return encrypted.toString();
    } catch (error) {
      throw new Error('Encryption failed: ' + (error as Error).message);
    }
  }

  /**
   * Decrypts data using AES-256-CBC
   */
  decrypt(encryptedData: string, key: string): any {
    try {
      const decrypted = CryptoJS.AES.decrypt(encryptedData, key, {
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      });
      
      const decryptedString = decrypted.toString(CryptoJS.enc.Utf8);
      
      if (!decryptedString) {
        throw new Error('Invalid decryption key or corrupted data');
      }
      
      // Try to parse as JSON, fallback to string
      try {
        return JSON.parse(decryptedString);
      } catch {
        return decryptedString;
      }
    } catch (error) {
      throw new Error('Decryption failed: ' + (error as Error).message);
    }
  }

  /**
   * Encrypts data with metadata for secure storage
   */
  encryptWithMetadata(data: any, key: string): string {
    const encrypted = this.encrypt(data, key);
    
    const metadata = {
      timestamp: Date.now(),
      version: '1.0',
      algorithm: 'AES-256-CBC',
      checksum: this.calculateChecksum(data)
    };
    
    const payload = {
      metadata,
      encrypted
    };
    
    return JSON.stringify(payload);
  }

  /**
   * Decrypts data with metadata validation
   */
  decryptWithMetadata(encryptedPayload: string, key: string): any {
    try {
      const payload = JSON.parse(encryptedPayload);
      
      if (!payload.metadata || !payload.encrypted) {
        throw new Error('Invalid encrypted payload format');
      }
      
      // Check if data has expired (optional)
      const age = Date.now() - payload.metadata.timestamp;
      const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
      
      if (age > maxAge) {
        throw new Error('Encrypted data has expired');
      }
      
      const decrypted = this.decrypt(payload.encrypted, key);
      
      // Verify checksum
      const calculatedChecksum = this.calculateChecksum(decrypted);
      if (calculatedChecksum !== payload.metadata.checksum) {
        throw new Error('Data integrity check failed');
      }
      
      return decrypted;
    } catch (error) {
      throw new Error('Decryption with metadata failed: ' + (error as Error).message);
    }
  }

  /**
   * Generates a random salt for key derivation
   */
  private generateSalt(): string {
    return CryptoJS.lib.WordArray.random(128 / 8).toString();
  }

  /**
   * Calculates a checksum for data integrity verification
   */
  private calculateChecksum(data: any): string {
    const dataString = typeof data === 'string' ? data : JSON.stringify(data);
    return CryptoJS.SHA256(dataString).toString();
  }

  /**
   * Creates a secure hash of sensitive strings
   */
  createSecureHash(input: string): string {
    return CryptoJS.SHA256(input + this.generateSalt()).toString();
  }

  /**
   * Validates encryption key strength
   */
  validateKeyStrength(key: string): {
    isValid: boolean;
    strength: 'weak' | 'medium' | 'strong';
    feedback: string[];
  } {
    const feedback: string[] = [];
    let strength: 'weak' | 'medium' | 'strong' = 'weak';
    
    if (key.length < 8) {
      feedback.push('Key is too short (minimum 8 characters)');
    } else if (key.length < 12) {
      strength = 'medium';
      feedback.push('Consider using a longer key for better security');
    } else if (key.length >= 16) {
      strength = 'strong';
    }
    
    if (!/[A-Z]/.test(key)) {
      feedback.push('Add uppercase letters for better security');
      strength = strength === 'strong' ? 'medium' : strength;
    }
    
    if (!/[a-z]/.test(key)) {
      feedback.push('Add lowercase letters for better security');
      strength = strength === 'strong' ? 'medium' : strength;
    }
    
    if (!/[0-9]/.test(key)) {
      feedback.push('Add numbers for better security');
      strength = strength === 'strong' ? 'medium' : strength;
    }
    
    if (!/[^A-Za-z0-9]/.test(key)) {
      feedback.push('Add special characters for better security');
      strength = strength === 'strong' ? 'medium' : strength;
    }
    
    return {
      isValid: key.length >= 8,
      strength,
      feedback
    };
  }

  /**
   * Wipes sensitive data from memory
   */
  secureWipe(data: any): void {
    if (typeof data === 'string') {
      // Overwrite string memory (limited effectiveness in JavaScript)
      data = '';
    } else if (Array.isArray(data)) {
      data.forEach((_, index) => {
        data[index] = null;
      });
    } else if (typeof data === 'object' && data !== null) {
      Object.keys(data).forEach(key => {
        data[key] = null;
      });
    }
  }
}

/**
 * Secure local storage wrapper with encryption
 */
export class SecureStorage {
  private encryptionManager: EncryptionManager;
  private encryptionKey?: string;

  constructor(config: StorageConfig) {
    this.encryptionManager = new EncryptionManager(config);
  }

  /**
   * Sets the encryption key (should be called after user provides passphrase)
   */
  setEncryptionKey(key: string): void {
    this.encryptionKey = key;
  }

  /**
   * Stores data securely in localStorage
   */
  setItem(key: string, value: any): boolean {
    try {
      if (!this.encryptionKey) {
        throw new Error('Encryption key not set');
      }
      
      const encrypted = this.encryptionManager.encryptWithMetadata(value, this.encryptionKey);
      localStorage.setItem(key, encrypted);
      
      return true;
    } catch (error) {
      console.error('Secure storage setItem failed:', error);
      return false;
    }
  }

  /**
   * Retrieves and decrypts data from localStorage
   */
  getItem(key: string): any {
    try {
      if (!this.encryptionKey) {
        throw new Error('Encryption key not set');
      }
      
      const encrypted = localStorage.getItem(key);
      if (!encrypted) {
        return null;
      }
      
      return this.encryptionManager.decryptWithMetadata(encrypted, this.encryptionKey);
    } catch (error) {
      console.error('Secure storage getItem failed:', error);
      return null;
    }
  }

  /**
   * Removes item from secure storage
   */
  removeItem(key: string): boolean {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Secure storage removeItem failed:', error);
      return false;
    }
  }

  /**
   * Clears all encrypted data
   */
  clear(): boolean {
    try {
      if (this.encryptionKey) {
        this.secureWipe(this.encryptionKey);
        this.encryptionKey = undefined;
      }
      
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Secure storage clear failed:', error);
      return false;
    }
  }

  /**
   * Gets all keys that start with a prefix
   */
  getKeys(prefix: string = ''): string[] {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        keys.push(key);
      }
    }
    return keys;
  }

  /**
   * Securely wipes sensitive data from memory
   */
  private secureWipe(data: any): void {
    this.encryptionManager.secureWipe(data);
  }
}

export default EncryptionManager;
