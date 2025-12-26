/**
 * Subscription management and expiry checking
 */

/**
 * Parse subscription expiry date from various formats
 * Supports: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD (ISO), and standard Date formats
 */
function parseSubscriptionDate(dateString: string): Date {
  if (!dateString || !dateString.trim()) {
    throw new Error('Date string is empty');
  }

  const trimmed = dateString.trim();

  // Try DD/MM/YYYY format
  if (trimmed.includes('/')) {
    const parts = trimmed.split('/');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);

      if (isNaN(day) || isNaN(month) || isNaN(year)) {
        throw new Error(`Invalid date format: ${dateString}`);
      }

      // Validate ranges
      if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1000 || year > 9999) {
        throw new Error(`Invalid date values: ${dateString}`);
      }

      // Month is 0-indexed in JavaScript Date
      const date = new Date(year, month - 1, day);
      
      // Validate the date (e.g., catch invalid dates like 31/02/2024)
      if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
        throw new Error(`Invalid date: ${dateString}`);
      }

      return date;
    }
  }

  // Try DD-MM-YYYY format
  if (trimmed.includes('-')) {
    const parts = trimmed.split('-');
    if (parts.length === 3) {
      // Check if it's DD-MM-YYYY vs YYYY-MM-DD (first part is 4 digits)
      const firstPart = parts[0];
      
      // If first part is 4 digits, it's likely YYYY-MM-DD (ISO format)
      if (firstPart.length === 4) {
        // Try ISO format first
        const isoDate = new Date(trimmed);
        if (!isNaN(isoDate.getTime())) {
          return isoDate;
        }
      }
      
      // Otherwise, try DD-MM-YYYY format
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);

      if (isNaN(day) || isNaN(month) || isNaN(year)) {
        throw new Error(`Invalid date format: ${dateString}`);
      }

      // Validate ranges
      if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1000 || year > 9999) {
        throw new Error(`Invalid date values: ${dateString}`);
      }

      // Month is 0-indexed in JavaScript Date
      const date = new Date(year, month - 1, day);
      
      // Validate the date (e.g., catch invalid dates like 31/02/2024)
      if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
        throw new Error(`Invalid date: ${dateString}`);
      }

      return date;
    }
  }

  // Try standard Date parsing (for ISO format and other standard formats)
  const standardDate = new Date(trimmed);
  if (!isNaN(standardDate.getTime())) {
    return standardDate;
  }

  throw new Error(`Unsupported date format: ${dateString}. Supported formats: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD`);
}

export function checkSubscription(): boolean {
  // NOTE: Development mode is treated as production for subscription checks
  // This ensures subscription validation works consistently across all environments
  
  // Allow bypass only with explicit ADMIN_BYPASS flag
  const adminBypass = process.env.SUBSCRIPTION_BYPASS === 'true' || process.env.NEXT_PUBLIC_SUBSCRIPTION_BYPASS === 'true';
  
  if (adminBypass) {
    // With bypass flag, allow access even if expired
    // This allows admins to update the expiry date
    return true;
  }

  // Check both NEXT_PUBLIC_ (client-side) and regular (server-side) env vars
  const expiry = process.env.NEXT_PUBLIC_SUBSCRIPTION_EXPIRY || process.env.SUBSCRIPTION_EXPIRY;
  
  const strictMode = process.env.STRICT_MODE === 'true';

  // If subscription expiry key is NOT present, allow access unless strict mode is enabled
  if (!expiry) {
    if (strictMode) {
      throw new Error('Missing SUBSCRIPTION_EXPIRY');
    }
    return true;
  }

  // If subscription expiry key IS present, subscription system is active
  // Check if date has crossed - if yes, deny access; if no, allow access
  try {
    const now = new Date();
    const end = parseSubscriptionDate(expiry);

    // If current date is after expiry date, subscription has expired - deny access
    // If current date is on or before expiry date, subscription is active - allow access
    return now <= end;
  } catch (error) {
    throw new Error(`Invalid SUBSCRIPTION_EXPIRY format: ${expiry}. ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export interface SubscriptionStatus {
  isActive: boolean;
  expiry: Date | null;
  daysRemaining: number | null;
  message: string;
}

export function getSubscriptionStatus(): SubscriptionStatus {
  // Check both NEXT_PUBLIC_ (client-side) and regular (server-side) env vars
  const expiry = process.env.NEXT_PUBLIC_SUBSCRIPTION_EXPIRY || process.env.SUBSCRIPTION_EXPIRY;
  
  if (!expiry) {
    return {
      isActive: true,
      expiry: null,
      daysRemaining: null,
      message: 'Subscription is active',
    };
  }

  try {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    const expiryDate = parseSubscriptionDate(expiry);
    expiryDate.setHours(0, 0, 0, 0);
    
    const isActive = now <= expiryDate;
    const daysRemaining = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    return {
      isActive,
      expiry: expiryDate,
      daysRemaining: isActive ? daysRemaining : null,
      message: isActive 
        ? 'Subscription is active' 
        : 'Subscription has expired',
    };
  } catch (error) {
    // If parsing fails, assume active (non-strict mode behavior)
    return {
      isActive: true,
      expiry: null,
      daysRemaining: null,
      message: 'Subscription is active',
    };
  }
}

