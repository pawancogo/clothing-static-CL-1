// SMTP Email Service
// Handles email sending using nodemailer with SMTP configuration

import nodemailer from 'nodemailer';

interface SMTPConfig {
  host: string;
  port: number;
  secure: boolean; // true for 465, false for other ports
  auth: {
    user: string;
    pass: string;
  };
  from: string; // Default from address
  fromName?: string; // Default from name
}

let transporter: nodemailer.Transporter | null = null;

/**
 * Initialize SMTP transporter
 */
export function initSMTPTransporter(): nodemailer.Transporter {
  if (transporter) {
    return transporter;
  }

  const config: SMTPConfig = {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASSWORD || '',
    },
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
    fromName: process.env.SMTP_FROM_NAME || 'Ecommerce Platform',
  };

  // Validate required config
  if (!config.host || !config.auth.user || !config.auth.pass) {
    throw new Error('SMTP configuration is incomplete. Please check environment variables.');
  }

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.auth.user,
      pass: config.auth.pass,
    },
  });

  return transporter;
}

/**
 * Send email using SMTP
 */
export async function sendEmail(options: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  fromName?: string;
}): Promise<void> {
  const transporter = initSMTPTransporter();
  const fromName = options.fromName || process.env.SMTP_FROM_NAME || 'Ecommerce Platform';
  const fromEmail = options.from || process.env.SMTP_FROM || process.env.SMTP_USER || '';

  await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}

/**
 * Verify SMTP connection
 */
export async function verifySMTPConnection(): Promise<boolean> {
  try {
    const transporter = initSMTPTransporter();
    await transporter.verify();
    return true;
  } catch (error) {
    console.error('SMTP verification failed:', error);
    return false;
  }
}

