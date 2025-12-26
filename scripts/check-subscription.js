/**
 * Build-time subscription check
 * This script runs before build to ensure subscription is valid
 * 
 * Supports date formats: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD (ISO)
 */

/**
 * Parse subscription expiry date from various formats
 * Supports: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD (ISO), and standard Date formats
 */
function parseSubscriptionDate(dateString) {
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
      // Check if it's DD-MM-YYYY (first part > 12 or second part > 12) vs YYYY-MM-DD (first part is 4 digits)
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

// NOTE: Development mode is treated as production for subscription checks
// This ensures subscription validation works consistently across all environments

// Allow bypass only with explicit ADMIN_BYPASS flag
const adminBypass = process.env.SUBSCRIPTION_BYPASS === 'true';

if (adminBypass) {
  console.log('⚠️  Subscription check bypassed (SUBSCRIPTION_BYPASS=true)');
  console.log('   Build will continue even if subscription is expired');
  process.exit(0);
}

// Check both NEXT_PUBLIC_ (client-side) and regular (server-side) env vars
const expiry = process.env.NEXT_PUBLIC_SUBSCRIPTION_EXPIRY || process.env.SUBSCRIPTION_EXPIRY;

// If subscription expiry key is NOT present, allow access (no subscription system active)
if (!expiry) {
  console.log('ℹ️  SUBSCRIPTION_EXPIRY not set - subscription system not active');
  console.log('   Build will continue (no subscription required)');
  process.exit(0);
}

// If subscription expiry key IS present, subscription system is active - check expiry

try {
  const now = new Date();
  const end = parseSubscriptionDate(expiry);

  if (now > end) {
    console.error('❌ Subscription has expired. Build blocked.');
    console.error(`   Current date: ${now.toISOString()}`);
    console.error(`   Expiry date: ${end.toISOString()}`);
    console.error('');
    console.error('💡 To bypass this check:');
    console.error('   1. Set SUBSCRIPTION_BYPASS=true in your environment');
    console.error('   2. Update NEXT_PUBLIC_SUBSCRIPTION_EXPIRY in .env.local with a future date');
    process.exit(1);
  }

  console.log('✅ Subscription is active');
  console.log(`   Expires: ${end.toISOString()}`);
} catch (error) {
  console.error(`❌ Invalid SUBSCRIPTION_EXPIRY format: ${expiry}`);
  console.error(`   Error: ${error.message}`);
  console.error(`   Supported formats: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD`);
  process.exit(1);
}

