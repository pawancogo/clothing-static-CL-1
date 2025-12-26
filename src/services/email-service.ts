/**
 * Email Service - Re-export from isolated email service
 * 
 * This file maintains backward compatibility.
 * The actual implementation is in src/services/email/
 */

export {
  EmailService,
  emailService,
  type ContactFormData,
  type OrderData,
  type EmailResult,
  type HtmlFormatterOptions,
} from './email';
