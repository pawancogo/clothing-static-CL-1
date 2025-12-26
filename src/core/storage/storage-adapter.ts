/**
 * Storage Adapter - Vendor-Agnostic Storage Abstraction
 * 
 * This provides a unified interface for different storage backends:
 * - localStorage
 * - sessionStorage
 * - IndexedDB
 * - Memory (for testing)
 * - Custom implementations
 * 
 * Usage in other projects:
 * 1. Copy this file
 * 2. Implement your storage backend
 * 3. Use the adapter interface
 */

export interface IStorageAdapter {
  get<T>(key: string, defaultValue?: T): T | null;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
  clear(): void;
  has(key: string): boolean;
  keys(): string[];
}

/**
 * localStorage adapter
 */
export class LocalStorageAdapter implements IStorageAdapter {
  private prefix: string;

  constructor(prefix: string = '') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return this.prefix ? `${this.prefix}${key}` : key;
  }

  get<T>(key: string, defaultValue?: T): T | null {
    if (typeof window === 'undefined') return defaultValue ?? null;
    
    try {
      const item = localStorage.getItem(this.getKey(key));
      if (item === null) return defaultValue ?? null;
      return JSON.parse(item) as T;
    } catch {
      return defaultValue ?? null;
    }
  }

  set<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.setItem(this.getKey(key), JSON.stringify(value));
    } catch (error) {
      console.error('Storage set error:', error);
    }
  }

  remove(key: string): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(this.getKey(key));
  }

  clear(): void {
    if (typeof window === 'undefined') return;
    
    if (this.prefix) {
      // Only clear keys with prefix
      const keys = Object.keys(localStorage);
      for (const key of keys) {
        if (key.startsWith(this.prefix)) {
          localStorage.removeItem(key);
        }
      }
    } else {
      localStorage.clear();
    }
  }

  has(key: string): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(this.getKey(key)) !== null;
  }

  keys(): string[] {
    if (typeof window === 'undefined') return [];
    
    const allKeys: string[] = [];
    if (this.prefix) {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          allKeys.push(key.slice(this.prefix.length));
        }
      }
    } else {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) allKeys.push(key);
      }
    }
    return allKeys;
  }
}

/**
 * sessionStorage adapter
 */
export class SessionStorageAdapter implements IStorageAdapter {
  private prefix: string;

  constructor(prefix: string = '') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return this.prefix ? `${this.prefix}${key}` : key;
  }

  get<T>(key: string, defaultValue?: T): T | null {
    if (typeof window === 'undefined') return defaultValue ?? null;
    
    try {
      const item = sessionStorage.getItem(this.getKey(key));
      if (item === null) return defaultValue ?? null;
      return JSON.parse(item) as T;
    } catch {
      return defaultValue ?? null;
    }
  }

  set<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    
    try {
      sessionStorage.setItem(this.getKey(key), JSON.stringify(value));
    } catch (error) {
      console.error('Storage set error:', error);
    }
  }

  remove(key: string): void {
    if (typeof window === 'undefined') return;
    sessionStorage.removeItem(this.getKey(key));
  }

  clear(): void {
    if (typeof window === 'undefined') return;
    
    if (this.prefix) {
      const keys = Object.keys(sessionStorage);
      for (const key of keys) {
        if (key.startsWith(this.prefix)) {
          sessionStorage.removeItem(key);
        }
      }
    } else {
      sessionStorage.clear();
    }
  }

  has(key: string): boolean {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem(this.getKey(key)) !== null;
  }

  keys(): string[] {
    if (typeof window === 'undefined') return [];
    
    const allKeys: string[] = [];
    if (this.prefix) {
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          allKeys.push(key.slice(this.prefix.length));
        }
      }
    } else {
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key) allKeys.push(key);
      }
    }
    return allKeys;
  }
}

/**
 * Memory storage adapter (for testing or SSR)
 */
export class MemoryStorageAdapter implements IStorageAdapter {
  private storage: Map<string, string> = new Map();

  get<T>(key: string, defaultValue?: T): T | null {
    const item = this.storage.get(key);
    if (!item) return defaultValue ?? null;
    try {
      return JSON.parse(item) as T;
    } catch {
      return defaultValue ?? null;
    }
  }

  set<T>(key: string, value: T): void {
    this.storage.set(key, JSON.stringify(value));
  }

  remove(key: string): void {
    this.storage.delete(key);
  }

  clear(): void {
    this.storage.clear();
  }

  has(key: string): boolean {
    return this.storage.has(key);
  }

  keys(): string[] {
    return Array.from(this.storage.keys());
  }
}

/**
 * Storage factory - creates appropriate adapter based on type
 */
export function createStorageAdapter(
  type: 'localStorage' | 'sessionStorage' | 'memory' = 'localStorage',
  prefix: string = ''
): IStorageAdapter {
  switch (type) {
    case 'localStorage':
      return new LocalStorageAdapter(prefix);
    case 'sessionStorage':
      return new SessionStorageAdapter(prefix);
    case 'memory':
      return new MemoryStorageAdapter();
    default:
      return new LocalStorageAdapter(prefix);
  }
}



