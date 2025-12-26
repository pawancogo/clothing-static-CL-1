/**
 * Core Types - Shared Type Definitions
 * 
 * This file contains generic, reusable type definitions that can be used
 * across multiple projects. No project-specific logic here.
 */

/**
 * Generic result type for operations
 */
export interface Result<T = void> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: string[];
}

/**
 * Generic pagination parameters
 */
export interface PaginationParams {
  page: number;
  limit: number;
  offset?: number;
}

/**
 * Generic paginated result
 */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Generic filter parameters
 */
export interface FilterParams {
  [key: string]: string | number | boolean | undefined;
}

/**
 * Generic sort parameters
 */
export interface SortParams {
  field: string;
  direction: 'asc' | 'desc';
}

/**
 * Generic service interface
 */
export interface IService {
  // Base interface - extend as needed
}

/**
 * Generic repository interface
 */
export interface IRepository<T> {
  findById(id: string): Promise<T | null>;
  findAll(params?: FilterParams): Promise<T[]>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
}

/**
 * Generic validator interface
 */
export interface IValidator<T> {
  validate(data: T): Result<T>;
}

/**
 * Generic formatter interface
 */
export interface IFormatter<TInput, TOutput> {
  format(input: TInput): TOutput;
}



