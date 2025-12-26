/**
 * Application Configuration - Project-specific config definitions
 * 
 * This file defines the configuration schema for this application.
 * For other projects, customize this file with your config needs.
 */

import { ConfigManager, createConfigManager } from './config-manager';

export interface AppConfig {
  // Email Configuration
  email: {
    serviceId: string;
    publicKey: string;
    customerTemplateId: string;
    adminTemplateId: string;
  };
  
  // Organization Configuration
  organization: {
    adminEmail?: string;
    contactEmail?: string;
  };
  
  // Data Source Configuration
  dataSource: {
    sheetId?: string;
    sheetFormat?: 'xlsx' | 'csv';
  };
  
  // Subscription Configuration
  subscription: {
    expiryDate?: string;
    bypass?: boolean;
  };
  
  // Feature Flags
  features: {
    verboseLogging?: boolean;
  };
}

/**
 * Application configuration manager
 * 
 * Loads config from environment variables with sensible defaults
 */
class AppConfigManager {
  private config: ConfigManager;

  constructor(config?: ConfigManager) {
    this.config = config || createConfigManager({
      prefix: 'NEXT_PUBLIC_',
      fallbackPrefix: '',
    });
  }

  /**
   * Get complete application configuration
   */
  getConfig(): AppConfig {
    return {
      email: {
        serviceId: this.config.getWithDefault('EMAILJS_SERVICE_ID', ''),
        publicKey: this.config.getWithDefault('EMAILJS_PUBLIC_KEY', ''),
        customerTemplateId: this.config.getWithDefault('EMAILJS_CUSTOMER_TEMPLATE_ID', ''),
        adminTemplateId: this.config.getWithDefault('EMAILJS_ADMIN_TEMPLATE_ID', ''),
      },
      organization: {
        adminEmail: this.config.get('ADMIN_EMAIL'),
        contactEmail: this.config.get('ORG_EMAIL'),
      },
      dataSource: {
        sheetId: this.config.get('SHEET_ID'),
        sheetFormat: (this.config.get('SHEET_FORMAT') || 'xlsx') as 'xlsx' | 'csv',
      },
      subscription: {
        expiryDate: this.config.get('SUBSCRIPTION_EXPIRY'),
        bypass: this.config.getBoolean('SUBSCRIPTION_BYPASS', false),
      },
      features: {
        verboseLogging: this.config.getBoolean('VERBOSE_LOGGING', false),
      },
    };
  }

  /**
   * Check if EmailJS is configured
   */
  isEmailJSConfigured(): boolean {
    const email = this.getConfig().email;
    return !!(
      email.serviceId &&
      email.publicKey &&
      (email.customerTemplateId || email.adminTemplateId)
    );
  }

  /**
   * Check if data source is configured
   */
  isDataSourceConfigured(): boolean {
    return !!this.getConfig().dataSource.sheetId;
  }
}

/**
 * Singleton instance
 */
export const appConfig = new AppConfigManager();

/**
 * Factory function for custom config (useful in other projects)
 */
export function createAppConfig(config: ConfigManager): AppConfigManager {
  return new AppConfigManager(config);
}



