/**
 * Email Service Core - Isolated EmailJS Integration
 * 
 * This is a reusable, isolated email service that can be used in any project.
 * It handles only the core EmailJS integration - no HTML formatting or project-specific logic.
 * 
 * Usage:
 * 1. Create an instance with your configuration
 * 2. Use sendEmail() method with subject and body
 * 3. Optionally extend with your own HTML formatters
 */

import emailjs from '@emailjs/browser';

export interface EmailConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

export interface EmailResult {
  success: boolean;
  error?: string;
}

export interface EmailParams {
  subject: string;
  body: string;
  [key: string]: string; // Allow additional parameters
}

/**
 * Core Email Service - Isolated and reusable
 * 
 * This service only handles EmailJS communication.
 * HTML formatting and business logic should be handled separately.
 */
export class EmailServiceCore {
  private config: EmailConfig;

  /**
   * Create a new EmailServiceCore instance
   * 
   * @param config - EmailJS configuration (serviceId, templateId, publicKey)
   */
  constructor(config: EmailConfig) {
    this.config = config;
  }

  /**
   * Send email via EmailJS
   * 
   * @param params - Email parameters (subject, body, and any additional params)
   * @returns Promise with success/error result
   */
  async sendEmail(params: EmailParams): Promise<EmailResult> {
    try {
      await emailjs.send(
        this.config.serviceId,
        this.config.templateId,
        params,
        this.config.publicKey
      );

      return { success: true };
    } catch (error) {
      console.error('EmailJS error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send email',
      };
    }
  }

  /**
   * Create mailto link as fallback
   */
  createMailtoLink(email: string, subject: string, body: string): string {
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(body);
    return `mailto:${email}?subject=${encodedSubject}&body=${encodedBody}`;
  }
}

/**
 * Factory function to create EmailServiceCore from environment variables
 * 
 * @param envPrefix - Prefix for environment variables (e.g., 'NEXT_PUBLIC_EMAILJS_')
 * @param templateIdEnvKey - Environment variable key for template ID
 * @returns EmailServiceCore instance or null if config is incomplete
 */
export function createEmailServiceFromEnv(
  envPrefix: string = 'NEXT_PUBLIC_EMAILJS_',
  templateIdEnvKey: string = 'TEMPLATE_ID'
): EmailServiceCore | null {
  const serviceId = (process.env[`${envPrefix}SERVICE_ID`] || process.env[`EMAILJS_SERVICE_ID`] || '').trim();
  const templateId = (process.env[`${envPrefix}${templateIdEnvKey}`] || process.env[`EMAILJS_${templateIdEnvKey}`] || '').trim();
  const publicKey = (process.env[`${envPrefix}PUBLIC_KEY`] || process.env[`EMAILJS_PUBLIC_KEY`] || '').trim();

  if (!serviceId || !templateId || !publicKey) {
    return null;
  }

  return new EmailServiceCore({ serviceId, templateId, publicKey });
}



