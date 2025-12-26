/**
 * Contact Service - Contact form business logic
 * 
 * Handles form validation, email sending, and mailto fallback
 * 
 * Uses generic validation and error handling from core module
 */

import { emailService, type ContactFormData, type EmailResult } from './email-service';
import { BaseService } from '@/core/services/base-service';
import { Validator, Validators } from '@/core/validation/validator';
import type { Result } from '@/core/types';

export interface ContactFormState {
  name: string;
  email: string;
  subject?: string;
  message: string;
  phone?: string;
  budget?: string;
}

export interface IContactService {
  validateForm(data: ContactFormState): { valid: boolean; errors: string[] };
  sendContactForm(data: ContactFormState, toEmail?: string): Promise<EmailResult>;
  sendWebsiteEnquiryForm(data: ContactFormState, toEmail?: string): Promise<EmailResult>;
  createMailtoBody(data: ContactFormState, subject: string): string;
}

/**
 * Contact service implementation
 * 
 * Extends BaseService for common functionality (error handling, validation helpers)
 */
export class ContactService extends BaseService implements IContactService {
  private validator: Validator<ContactFormState>;

  constructor() {
    super();
    // Setup reusable validator
    this.validator = new Validator<ContactFormState>()
      .addRule('name', Validators.required())
      .addRule('email', Validators.email())
      .addRule('message', Validators.required());
  }

  /**
   * Validate contact form data using generic validator
   */
  validateForm(data: ContactFormState): { valid: boolean; errors: string[] } {
    const result = this.validator.validate(data);
    return {
      valid: result.success,
      errors: result.errors || [],
    };
  }

  /**
   * Send contact form via email service (for contact us page - org email)
   */
  async sendContactForm(data: ContactFormState, toEmail?: string): Promise<EmailResult> {
    const validation = this.validateForm(data);
    
    if (!validation.valid) {
      return {
        success: false,
        error: validation.errors.join(', '),
      };
    }

    const emailData: ContactFormData = {
      name: data.name.trim(),
      email: data.email.trim(),
      message: data.message.trim(),
      subject: data.subject?.trim(),
      phone: data.phone?.trim(),
      budget: data.budget?.trim(),
    };

    return emailService.sendContactEmail(emailData);
  }

  /**
   * Send website enquiry form via email service (for website enquiry page - admin email)
   */
  async sendWebsiteEnquiryForm(data: ContactFormState, toEmail?: string): Promise<EmailResult> {
    const validation = this.validateForm(data);
    
    if (!validation.valid) {
      return {
        success: false,
        error: validation.errors.join(', '),
      };
    }

    const emailData: ContactFormData = {
      name: data.name.trim(),
      email: data.email.trim(),
      message: data.message.trim(),
      subject: data.subject?.trim(),
      phone: data.phone?.trim(),
      budget: data.budget?.trim(),
    };

    return emailService.sendWebsiteEnquiryEmail(emailData, toEmail);
  }

  /**
   * Create mailto body text from form data
   */
  createMailtoBody(data: ContactFormState, subject: string): string {
    const lines: string[] = [];
    
    lines.push(`Name: ${data.name}`);
    lines.push(`Email: ${data.email}`);
    
    if (data.phone) {
      lines.push(`Phone: ${data.phone}`);
    }
    
    if (data.budget) {
      lines.push(`Budget: ${data.budget}`);
    }
    
    if (data.subject && data.subject !== subject) {
      lines.push(`Subject: ${data.subject}`);
    }
    
    lines.push('');
    lines.push('Message:');
    lines.push(data.message);

    return lines.join('\n');
  }
}

/**
 * Singleton instance of contact service
 */
export const contactService = new ContactService();

