/**
 * Validation System - Reusable Validation Utilities
 * 
 * Generic validation functions that can be used across projects.
 * No project-specific validation rules here.
 */

import type { Result } from '../types';

export interface ValidationRule<T> {
  validate(value: T, field: string): string | null;
}

/**
 * Email validation rule
 */
export class EmailRule implements ValidationRule<string> {
  validate(value: string, field: string): string | null {
    if (!value || value.trim().length === 0) {
      return `${field} is required`;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return `${field} must be a valid email address`;
    }
    return null;
  }
}

/**
 * Required field validation rule
 */
export class RequiredRule implements ValidationRule<string> {
  validate(value: string, field: string): string | null {
    if (!value || value.trim().length === 0) {
      return `${field} is required`;
    }
    return null;
  }
}

/**
 * Min length validation rule
 */
export class MinLengthRule implements ValidationRule<string> {
  constructor(private minLength: number) {}

  validate(value: string, field: string): string | null {
    if (value && value.length < this.minLength) {
      return `${field} must be at least ${this.minLength} characters`;
    }
    return null;
  }
}

/**
 * Max length validation rule
 */
export class MaxLengthRule implements ValidationRule<string> {
  constructor(private maxLength: number) {}

  validate(value: string, field: string): string | null {
    if (value && value.length > this.maxLength) {
      return `${field} must be at most ${this.maxLength} characters`;
    }
    return null;
  }
}

/**
 * Pattern validation rule
 */
export class PatternRule implements ValidationRule<string> {
  constructor(
    private pattern: RegExp,
    private message?: string
  ) {}

  validate(value: string, field: string): string | null {
    if (value && !this.pattern.test(value)) {
      return this.message || `${field} format is invalid`;
    }
    return null;
  }
}

/**
 * Generic validator
 */
export class Validator<T extends Record<string, any>> {
  private rules: Map<string, ValidationRule<any>[]> = new Map();

  /**
   * Add validation rule for a field
   */
  addRule(field: keyof T, rule: ValidationRule<any>): this {
    if (!this.rules.has(field as string)) {
      this.rules.set(field as string, []);
    }
    this.rules.get(field as string)!.push(rule);
    return this;
  }

  /**
   * Validate an object
   */
  validate(data: T): Result<T> {
    const errors: string[] = [];

    for (const [field, rules] of this.rules.entries()) {
      const value = data[field];
      for (const rule of rules) {
        const error = rule.validate(value, field);
        if (error) {
          errors.push(error);
        }
      }
    }

    if (errors.length > 0) {
      return {
        success: false,
        errors,
      };
    }

    return {
      success: true,
      data,
    };
  }
}

/**
 * Common validators factory
 */
export class Validators {
  static email(): EmailRule {
    return new EmailRule();
  }

  static required(): RequiredRule {
    return new RequiredRule();
  }

  static minLength(length: number): MinLengthRule {
    return new MinLengthRule(length);
  }

  static maxLength(length: number): MaxLengthRule {
    return new MaxLengthRule(length);
  }

  static pattern(regex: RegExp, message?: string): PatternRule {
    return new PatternRule(regex, message);
  }
}



