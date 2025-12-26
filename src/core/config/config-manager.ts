/**
 * Configuration Manager - Centralized, Vendor-Agnostic Configuration
 * 
 * This is a generic configuration system that can work with any environment
 * and any configuration source (env vars, config files, API, etc.)
 * 
 * Usage in other projects:
 * 1. Copy this file
 * 2. Define your config schema
 * 3. Provide config values via your preferred method
 */

export interface ConfigSource {
  get(key: string): string | undefined;
  getAll(): Record<string, string>;
}

/**
 * Environment variable config source (default)
 */
export class EnvConfigSource implements ConfigSource {
  private prefix: string;
  private fallbackPrefix?: string;

  constructor(prefix: string = '', fallbackPrefix?: string) {
    this.prefix = prefix;
    this.fallbackPrefix = fallbackPrefix;
  }

  get(key: string): string | undefined {
    const prefixedKey = this.prefix ? `${this.prefix}${key}` : key;
    const value = typeof process !== 'undefined' && process.env
      ? process.env[prefixedKey]
      : undefined;
    
    if (value) return value;
    
    // Try fallback prefix
    if (this.fallbackPrefix) {
      const fallbackKey = `${this.fallbackPrefix}${key}`;
      return typeof process !== 'undefined' && process.env
        ? process.env[fallbackKey]
        : undefined;
    }
    
    return undefined;
  }

  getAll(): Record<string, string> {
    const result: Record<string, string> = {};
    if (typeof process === 'undefined' || !process.env) return result;
    
    const env = process.env;
    const keys = Object.keys(env);
    
    for (const key of keys) {
      if (this.prefix && key.startsWith(this.prefix)) {
        const configKey = key.slice(this.prefix.length);
        result[configKey] = env[key] || '';
      } else if (!this.prefix) {
        result[key] = env[key] || '';
      }
    }
    
    return result;
  }
}

/**
 * Static config source (for hardcoded or file-based config)
 */
export class StaticConfigSource implements ConfigSource {
  private config: Record<string, string>;

  constructor(config: Record<string, string>) {
    this.config = config;
  }

  get(key: string): string | undefined {
    return this.config[key];
  }

  getAll(): Record<string, string> {
    return { ...this.config };
  }
}

/**
 * Configuration Manager - Generic, reusable config system
 */
export class ConfigManager {
  private sources: ConfigSource[];

  constructor(sources: ConfigSource[] = []) {
    this.sources = sources.length > 0 
      ? sources 
      : [new EnvConfigSource('NEXT_PUBLIC_', '')];
  }

  /**
   * Get config value (checks sources in order)
   */
  get(key: string): string | undefined {
    for (const source of this.sources) {
      const value = source.get(key);
      if (value !== undefined) return value;
    }
    return undefined;
  }

  /**
   * Get config value with default
   */
  getWithDefault(key: string, defaultValue: string): string {
    return this.get(key) || defaultValue;
  }

  /**
   * Get boolean config value
   */
  getBoolean(key: string, defaultValue: boolean = false): boolean {
    const value = this.get(key);
    if (!value) return defaultValue;
    return value.toLowerCase() === 'true' || value === '1';
  }

  /**
   * Get number config value
   */
  getNumber(key: string, defaultValue?: number): number | undefined {
    const value = this.get(key);
    if (!value) return defaultValue;
    const num = Number(value);
    return isNaN(num) ? defaultValue : num;
  }

  /**
   * Get all config values
   */
  getAll(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const source of this.sources) {
      Object.assign(result, source.getAll());
    }
    return result;
  }

  /**
   * Add a config source
   */
  addSource(source: ConfigSource): void {
    this.sources.push(source);
  }
}

/**
 * Factory function to create config manager with common setup
 */
export function createConfigManager(options?: {
  prefix?: string;
  fallbackPrefix?: string;
  staticConfig?: Record<string, string>;
}): ConfigManager {
  const sources: ConfigSource[] = [];

  // Add static config first (highest priority)
  if (options?.staticConfig) {
    sources.push(new StaticConfigSource(options.staticConfig));
  }

  // Add environment config
  sources.push(new EnvConfigSource(
    options?.prefix || 'NEXT_PUBLIC_',
    options?.fallbackPrefix
  ));

  return new ConfigManager(sources);
}



