/**
 * Cart Service - Business logic for shopping cart operations
 * 
 * Handles cart operations: add, remove, update, clear
 * Separates business logic from UI components (Clean Architecture)
 */

import { storageService } from './storage-service';

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  collection?: string;
}

export interface ICartService {
  getCart(storageKey?: string): CartItem[];
  addItem(item: CartItem, storageKey?: string): CartItem[];
  updateQuantity(itemId: string, quantity: number, storageKey?: string): CartItem[];
  removeItem(itemId: string, storageKey?: string): CartItem[];
  clearCart(storageKey?: string): void;
  getTotal(cart: CartItem[]): number;
  getItemCount(cart: CartItem[]): number;
  notifyCartUpdate(): void;
}

/**
 * Cart service implementation
 */
export class CartService implements ICartService {
  private readonly DEFAULT_STORAGE_KEY = 'cart';

  /**
   * Get cart from storage
   */
  getCart(storageKey: string = this.DEFAULT_STORAGE_KEY): CartItem[] {
    const cart = storageService.get<CartItem[]>(storageKey, []);
    return Array.isArray(cart) ? cart : [];
  }

  /**
   * Add item to cart (or update quantity if exists)
   */
  addItem(item: CartItem, storageKey: string = this.DEFAULT_STORAGE_KEY): CartItem[] {
    const cart = this.getCart(storageKey);
    const existingItemIndex = cart.findIndex(cartItem => cartItem.id === item.id);

    if (existingItemIndex >= 0) {
      // Update quantity if item already exists
      cart[existingItemIndex].quantity += item.quantity;
    } else {
      // Add new item
      cart.push(item);
    }

    this.saveCart(cart, storageKey);
    this.notifyCartUpdate();
    return cart;
  }

  /**
   * Update item quantity
   */
  updateQuantity(itemId: string, quantity: number, storageKey: string = this.DEFAULT_STORAGE_KEY): CartItem[] {
    const cart = this.getCart(storageKey);
    const updated = cart.map(item => {
      if (item.id === itemId) {
        return { ...item, quantity: Math.max(1, quantity) };
      }
      return item;
    });

    this.saveCart(updated, storageKey);
    this.notifyCartUpdate();
    return updated;
  }

  /**
   * Remove item from cart
   */
  removeItem(itemId: string, storageKey: string = this.DEFAULT_STORAGE_KEY): CartItem[] {
    const cart = this.getCart(storageKey);
    const updated = cart.filter(item => item.id !== itemId);

    this.saveCart(updated, storageKey);
    this.notifyCartUpdate();
    return updated;
  }

  /**
   * Clear all items from cart
   */
  clearCart(storageKey: string = this.DEFAULT_STORAGE_KEY): void {
    storageService.set(storageKey, []);
    this.notifyCartUpdate();
  }

  /**
   * Calculate total price
   */
  getTotal(cart: CartItem[]): number {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  /**
   * Calculate total item count
   */
  getItemCount(cart: CartItem[]): number {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  /**
   * Notify other components of cart update
   */
  notifyCartUpdate(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cartUpdated'));
    }
  }

  /**
   * Save cart to storage
   */
  private saveCart(cart: CartItem[], storageKey: string): void {
    storageService.set(storageKey, cart);
  }
}

/**
 * Singleton instance of cart service
 */
export const cartService = new CartService();

