/**
 * Email Service - Project-specific wrapper
 * 
 * This file provides a convenient wrapper around the isolated EmailServiceCore
 * with project-specific configuration and HTML formatters.
 * 
 * For use in other projects:
 * 1. Copy email-service-core.ts and html-formatters.ts
 * 2. Create your own wrapper like this one with your configuration
 * 3. Customize HTML formatters as needed
 */

import { EmailServiceCore, createEmailServiceFromEnv, type EmailResult } from './email-service-core';
import {
  formatContactFormHTML,
  formatWebsiteEnquiryHTML,
  formatOrderConfirmationHTML,
  formatOrderNotificationHTML,
  type ContactFormData,
  type OrderData,
  type HtmlFormatterOptions,
} from './html-formatters';

// Re-export types for convenience
export type { ContactFormData, OrderData, EmailResult, HtmlFormatterOptions };

/**
 * Project-specific email service wrapper
 * 
 * This combines the isolated EmailServiceCore with HTML formatters
 * and project-specific configuration.
 */
export class EmailService {
  private customerService: EmailServiceCore | null;
  private adminService: EmailServiceCore | null;
  private formatterOptions: HtmlFormatterOptions;

  constructor(options?: {
    customerConfig?: { serviceId: string; templateId: string; publicKey: string };
    adminConfig?: { serviceId: string; templateId: string; publicKey: string };
    formatterOptions?: HtmlFormatterOptions;
  }) {
    // If configs provided, use them; otherwise try to load from env
    if (options?.customerConfig) {
      this.customerService = new EmailServiceCore(options.customerConfig);
    } else {
      this.customerService = createEmailServiceFromEnv('NEXT_PUBLIC_EMAILJS_', 'CUSTOMER_TEMPLATE_ID');
    }

    if (options?.adminConfig) {
      this.adminService = new EmailServiceCore(options.adminConfig);
    } else {
      this.adminService = createEmailServiceFromEnv('NEXT_PUBLIC_EMAILJS_', 'ADMIN_TEMPLATE_ID');
    }

    this.formatterOptions = options?.formatterOptions || {
      currencySymbol: '₹',
      companyName: 'Us',
    };
  }

  /**
   * Generic method to send email with subject and body
   */
  async sendEmailWithTemplate(
    templateType: 'customer' | 'admin',
    subject: string,
    body: string,
    additionalParams?: Record<string, string>
  ): Promise<EmailResult> {
    const service = templateType === 'customer' ? this.customerService : this.adminService;

    if (!service) {
      return {
        success: false,
        error: `EmailJS ${templateType} template configuration missing`,
      };
    }

    return service.sendEmail({
      subject,
      body,
      ...additionalParams,
    });
  }

  /**
   * Send contact email to customer (confirmation)
   */
  async sendContactEmail(data: ContactFormData): Promise<EmailResult> {
    const subject = `Thank You for Contacting Us - ${data.subject || 'Your Message'}`;
    const body = formatContactFormHTML(data, this.formatterOptions);
    return this.sendEmailWithTemplate('customer', subject, body);
  }

  /**
   * Send website enquiry email to admin
   */
  async sendWebsiteEnquiryEmail(data: ContactFormData, toEmail?: string): Promise<EmailResult> {
    const subject = `New Website Enquiry from ${data.name}`;
    const body = formatWebsiteEnquiryHTML(data, this.formatterOptions);
    const additionalParams: Record<string, string> = {};
    if (toEmail) additionalParams.to_email = toEmail;
    return this.sendEmailWithTemplate('admin', subject, body, additionalParams);
  }

  /**
   * Send order confirmation email to customer
   */
  async sendOrderConfirmationEmail(orderData: OrderData): Promise<EmailResult> {
    const subject = `Order Confirmation - Order #${orderData.orderNumber}`;
    const body = formatOrderConfirmationHTML(orderData, this.formatterOptions);
    return this.sendEmailWithTemplate('customer', subject, body);
  }

  /**
   * Send order notification email to organization
   */
  async sendOrderNotificationEmail(orderData: OrderData, toEmail?: string): Promise<EmailResult> {
    const subject = `New Order Received - Order #${orderData.orderNumber}`;
    const body = formatOrderNotificationHTML(orderData, this.formatterOptions);
    const additionalParams: Record<string, string> = {};
    if (toEmail) additionalParams.to_email = toEmail;
    return this.sendEmailWithTemplate('admin', subject, body, additionalParams);
  }

  /**
   * Create mailto link as fallback
   */
  createMailtoLink(email: string, subject: string, body: string): string {
    const service = this.customerService || this.adminService;
    if (service) {
      return service.createMailtoLink(email, subject, body);
    }
    // Fallback if no service configured
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(body);
    return `mailto:${email}?subject=${encodedSubject}&body=${encodedBody}`;
  }

  /**
   * Get email config (for checking if EmailJS is configured)
   * Returns config if at least one template is configured
   */
  getEmailConfig() {
    return (this.customerService || this.adminService) ? { configured: true } : null;
  }
}

/**
 * Singleton instance - uses environment variables by default
 * 
 * For other projects, you can create your own instance with custom config:
 * 
 * const emailService = new EmailService({
 *   customerConfig: { serviceId: '...', templateId: '...', publicKey: '...' },
 *   adminConfig: { serviceId: '...', templateId: '...', publicKey: '...' },
 *   formatterOptions: { currencySymbol: '$', companyName: 'My Company' }
 * });
 */
export const emailService = new EmailService();

