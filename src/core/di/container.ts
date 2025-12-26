/**
 * Dependency Injection Container - Simple DI System
 * 
 * Provides a lightweight dependency injection system for better
 * testability and modularity. Can be used in any project.
 */

export type ServiceFactory<T> = () => T;
export type ServiceIdentifier = string | symbol;

/**
 * Simple dependency injection container
 */
export class DIContainer {
  private services: Map<ServiceIdentifier, ServiceFactory<any>> = new Map();
  private singletons: Map<ServiceIdentifier, any> = new Map();

  /**
   * Register a service factory
   */
  register<T>(
    identifier: ServiceIdentifier,
    factory: ServiceFactory<T>,
    singleton: boolean = true
  ): void {
    if (singleton) {
      // Store factory for lazy initialization
      this.services.set(identifier, factory);
    } else {
      // For non-singletons, wrap factory to always create new instance
      this.services.set(identifier, () => factory());
    }
  }

  /**
   * Register a singleton instance
   */
  registerInstance<T>(identifier: ServiceIdentifier, instance: T): void {
    this.singletons.set(identifier, instance);
  }

  /**
   * Resolve a service
   */
  resolve<T>(identifier: ServiceIdentifier): T {
    // Check if already instantiated singleton
    if (this.singletons.has(identifier)) {
      return this.singletons.get(identifier) as T;
    }

    // Get factory
    const factory = this.services.get(identifier);
    if (!factory) {
      throw new Error(`Service not found: ${String(identifier)}`);
    }

    // Create instance
    const instance = factory() as T;

    // Cache singleton if it's a singleton service
    if (this.services.has(identifier)) {
      this.singletons.set(identifier, instance);
    }

    return instance;
  }

  /**
   * Check if service is registered
   */
  has(identifier: ServiceIdentifier): boolean {
    return this.services.has(identifier) || this.singletons.has(identifier);
  }

  /**
   * Clear all services (useful for testing)
   */
  clear(): void {
    this.services.clear();
    this.singletons.clear();
  }
}

/**
 * Global container instance
 */
export const container = new DIContainer();

/**
 * Service identifiers (use symbols for type safety)
 */
export const ServiceIds = {
  // Storage
  Storage: Symbol('Storage'),
  
  // Services
  EmailService: Symbol('EmailService'),
  ContactService: Symbol('ContactService'),
  OrderService: Symbol('OrderService'),
  CartService: Symbol('CartService'),
  
  // Config
  Config: Symbol('Config'),
  
  // Data
  DataRepository: Symbol('DataRepository'),
} as const;



