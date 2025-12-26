/**
 * Error Handler - Centralized Error Handling
 * 
 * Generic error handling system that can be used across projects.
 * Provides consistent error formatting and handling.
 */

export enum ErrorCode {
  // Validation errors (1xxx)
  VALIDATION_ERROR = 1000,
  REQUIRED_FIELD = 1001,
  INVALID_FORMAT = 1002,
  
  // Configuration errors (2xxx)
  CONFIG_MISSING = 2000,
  CONFIG_INVALID = 2001,
  
  // Service errors (3xxx)
  SERVICE_UNAVAILABLE = 3000,
  SERVICE_ERROR = 3001,
  
  // Data errors (4xxx)
  DATA_NOT_FOUND = 4000,
  DATA_INVALID = 4001,
  
  // Network errors (5xxx)
  NETWORK_ERROR = 5000,
  TIMEOUT = 5001,
  
  // Unknown errors (9xxx)
  UNKNOWN_ERROR = 9000,
}

export interface AppError {
  code: ErrorCode;
  message: string;
  details?: Record<string, any>;
  originalError?: Error;
}

/**
 * Application error class
 */
export class AppError extends Error {
  code: ErrorCode;
  details?: Record<string, any>;
  originalError?: Error;

  constructor(
    code: ErrorCode,
    message: string,
    details?: Record<string, any>,
    originalError?: Error
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.originalError = originalError;
    
    // Maintains proper stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }

  /**
   * Convert to plain object
   */
  toJSON(): AppError {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
      name: this.name,
    } as AppError;
  }
}

/**
 * Error handler utility
 */
export class ErrorHandler {
  /**
   * Create error from unknown error
   */
  static fromError(error: unknown, code: ErrorCode = ErrorCode.UNKNOWN_ERROR): AppError {
    if (error instanceof AppError) {
      return error;
    }

    if (error instanceof Error) {
      return new AppError(code, error.message, undefined, error);
    }

    return new AppError(
      code,
      typeof error === 'string' ? error : 'An unknown error occurred'
    );
  }

  /**
   * Create validation error
   */
  static validationError(message: string, details?: Record<string, any>): AppError {
    return new AppError(ErrorCode.VALIDATION_ERROR, message, details);
  }

  /**
   * Create config error
   */
  static configError(message: string, details?: Record<string, any>): AppError {
    return new AppError(ErrorCode.CONFIG_MISSING, message, details);
  }

  /**
   * Create service error
   */
  static serviceError(message: string, details?: Record<string, any>): AppError {
    return new AppError(ErrorCode.SERVICE_ERROR, message, details);
  }

  /**
   * Handle error and return user-friendly message
   */
  static handle(error: unknown): { message: string; code: ErrorCode } {
    const appError = this.fromError(error);
    
    // Map error codes to user-friendly messages
    const userMessages: Record<ErrorCode, string> = {
      [ErrorCode.VALIDATION_ERROR]: 'Please check your input and try again',
      [ErrorCode.REQUIRED_FIELD]: 'Please fill in all required fields',
      [ErrorCode.INVALID_FORMAT]: 'Invalid format. Please check your input',
      [ErrorCode.CONFIG_MISSING]: 'Configuration error. Please contact support',
      [ErrorCode.CONFIG_INVALID]: 'Configuration error. Please contact support',
      [ErrorCode.SERVICE_UNAVAILABLE]: 'Service temporarily unavailable. Please try again later',
      [ErrorCode.SERVICE_ERROR]: 'An error occurred. Please try again',
      [ErrorCode.DATA_NOT_FOUND]: 'The requested information was not found',
      [ErrorCode.DATA_INVALID]: 'Invalid data. Please try again',
      [ErrorCode.NETWORK_ERROR]: 'Network error. Please check your connection',
      [ErrorCode.TIMEOUT]: 'Request timed out. Please try again',
      [ErrorCode.UNKNOWN_ERROR]: 'An unexpected error occurred. Please try again',
    };

    return {
      message: userMessages[appError.code] || appError.message,
      code: appError.code,
    };
  }
}



