/**
 * Service Interfaces - Abstract Service Contracts
 * 
 * These interfaces define contracts for services that can be implemented
 * differently in different projects. No implementations here - just contracts.
 */

import type { Result } from '../types';

/**
 * Email service interface
 */
export interface IEmailService {
  sendEmail(subject: string, body: string, options?: Record<string, any>): Promise<Result>;
}

/**
 * Contact service interface
 */
export interface IContactService {
  validateForm(data: Record<string, any>): Result;
  sendForm(data: Record<string, any>): Promise<Result>;
}

/**
 * Order service interface
 */
export interface IOrderService {
  validateOrder(data: Record<string, any>): Result;
  placeOrder(data: Record<string, any>): Promise<Result>;
  calculateTotals(items: any[]): any;
}

/**
 * Cart service interface
 */
export interface ICartService {
  getCart(): any[];
  addItem(item: any): any[];
  removeItem(itemId: string): any[];
  updateQuantity(itemId: string, quantity: number): any[];
  clearCart(): void;
  getTotal(cart: any[]): number;
}

/**
 * Storage service interface
 */
export interface IStorageService {
  get<T>(key: string, defaultValue?: T): T | null;
  set<T>(key: string, value: T): boolean;
  remove(key: string): boolean;
  clear(): boolean;
  exists(key: string): boolean;
}

/**
 * Data repository interface
 */
export interface IDataRepository {
  getData<T = any>(path?: string): Promise<T>;
  isAvailable(): boolean;
}



