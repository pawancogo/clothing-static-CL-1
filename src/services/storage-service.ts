/**
 * Storage Service - Wrapper around storage adapter
 * 
 * This service uses the generic storage adapter from core module.
 * Can be easily switched to use different storage backends.
 */

import { IStorageAdapter, createStorageAdapter } from '@/core/storage/storage-adapter';

export interface IStorageService {
  get<T>(key: string, defaultValue?: T): T | null;
  set<T>(key: string, value: T): boolean;
  remove(key: string): boolean;
  clear(): boolean;
  exists(key: string): boolean;
}

/**
 * Storage service implementation using storage adapter
 */
export class StorageService implements IStorageService {
  private adapter: IStorageAdapter;

  constructor(adapter?: IStorageAdapter) {
    // Use provided adapter or create default (localStorage)
    this.adapter = adapter || createStorageAdapter('localStorage');
  }

  get<T>(key: string, defaultValue?: T): T | null {
    return this.adapter.get(key, defaultValue);
  }

  set<T>(key: string, value: T): boolean {
    try {
      this.adapter.set(key, value);
      return true;
    } catch (error) {
      console.warn(`Failed to set item (key: ${key}):`, error);
      return false;
    }
  }

  remove(key: string): boolean {
    try {
      this.adapter.remove(key);
      return true;
    } catch (error) {
      console.warn(`Failed to remove item (key: ${key}):`, error);
      return false;
    }
  }

  clear(): boolean {
    try {
      this.adapter.clear();
      return true;
    } catch (error) {
      console.warn('Failed to clear storage:', error);
      return false;
    }
  }

  exists(key: string): boolean {
    return this.adapter.has(key);
  }
}

/**
 * Singleton instance (uses localStorage by default)
 * 
 * For other projects, create your own instance:
 * const storageService = new StorageService(createStorageAdapter('sessionStorage', 'myapp_'));
 */
export const storageService = new StorageService();

