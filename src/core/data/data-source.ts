/**
 * Data Source Abstraction - Vendor-Agnostic Data Layer
 * 
 * This provides a generic interface for different data sources:
 * - Local files (TypeScript/JSON)
 * - REST API
 * 
 * Usage in other projects:
 * 1. Copy this file
 * 2. Implement your data source adapter
 * 3. Use the interface
 */

export interface IDataSource {
  /**
   * Fetch data from the source
   */
  fetch<T = any>(path: string, options?: Record<string, any>): Promise<T>;
  
  /**
   * Check if data source is available
   */
  isAvailable(): boolean;
  
  /**
   * Get data source type
   */
  getType(): string;
}

/**
 * Local file data source adapter
 */
export class LocalFileDataSource implements IDataSource {
  private basePath: string;

  constructor(basePath: string = '@/data') {
    this.basePath = basePath;
  }

  async fetch<T = any>(path: string, options?: Record<string, any>): Promise<T> {
    // Dynamic import of local file
    try {
      const module = await import(`${this.basePath}/${path}`);
      return (module.default || module) as T;
    } catch (error) {
      throw new Error(`Failed to load local file: ${path}`);
    }
  }

  isAvailable(): boolean {
    return true; // Local files are always available
  }

  getType(): string {
    return 'local-file';
  }
}

/**
 * REST API data source adapter
 */
export class RestApiDataSource implements IDataSource {
  private baseUrl: string;
  private headers?: Record<string, string>;

  constructor(baseUrl: string, headers?: Record<string, string>) {
    this.baseUrl = baseUrl;
    this.headers = headers;
  }

  async fetch<T = any>(path: string, options?: Record<string, any>): Promise<T> {
    const url = `${this.baseUrl}/${path}`;
    const response = await fetch(url, {
      method: options?.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.headers,
        ...options?.headers,
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.statusText}`);
    }

    return response.json() as T;
  }

  isAvailable(): boolean {
    return !!this.baseUrl;
  }

  getType(): string {
    return 'rest-api';
  }
}

/**
 * Data source factory
 */
export function createDataSource(
  type: 'local-file' | 'rest-api',
  config: {
    basePath?: string;
    baseUrl?: string;
    headers?: Record<string, string>;
  }
): IDataSource {
  switch (type) {
    case 'local-file':
      return new LocalFileDataSource(config.basePath);
    case 'rest-api':
      if (!config.baseUrl) {
        throw new Error('baseUrl is required for REST API data source');
      }
      return new RestApiDataSource(config.baseUrl, config.headers);
    default:
      throw new Error(`Unknown data source type: ${type}`);
  }
}



