/**
 * Base Service - Generic Service Foundation
 * 
 * Provides common functionality for all services:
 * - Error handling
 * - Validation
 * - Result formatting
 * 
 * All services should extend this or implement similar patterns.
 */

import type { Result } from '../types';
import { ErrorHandler, ErrorCode } from '../errors/error-handler';

/**
 * Base service class with common functionality
 */
export abstract class BaseService {
  /**
   * Create success result
   */
  protected success<T>(data?: T): Result<T> {
    return {
      success: true,
      data,
    };
  }

  /**
   * Create error result
   */
  protected error<T = void>(message: string, code: ErrorCode = ErrorCode.UNKNOWN_ERROR): Result<T> {
    return {
      success: false,
      error: message,
    };
  }

  /**
   * Handle error and return result
   */
  protected handleError(error: unknown, defaultMessage: string = 'An error occurred'): Result {
    const appError = ErrorHandler.fromError(error);
    const handled = ErrorHandler.handle(error);
    return {
      success: false,
      error: handled.message || defaultMessage,
    };
  }

  /**
   * Validate required fields
   */
  protected validateRequired<T extends Record<string, any>>(
    data: T,
    fields: (keyof T)[]
  ): Result<T> {
    const missing: string[] = [];
    
    for (const field of fields) {
      const value = data[field];
      if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
        missing.push(String(field));
      }
    }

    if (missing.length > 0) {
      return this.error(
        `Missing required fields: ${missing.join(', ')}`,
        ErrorCode.REQUIRED_FIELD
      );
    }

    return this.success(data);
  }
}



